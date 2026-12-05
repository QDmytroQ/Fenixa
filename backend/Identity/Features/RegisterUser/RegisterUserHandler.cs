using FluentValidation;
using Identity.Domain.Entities;
using Identity.Features.Common;
using Identity.Infrastructure;
using Identity.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Domain.Enums;
using Shared.Messaging.IntegrationEvents;
using Shared.OperationResults;

namespace Identity.Features.RegisterUser;

public sealed class RegisterUserCommandValidator : AbstractValidator<RegisterUserCommand>
{
    public RegisterUserCommandValidator()
    {
        RuleFor(x => x.Username).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(320);
        RuleFor(x => x.Password).ApplyPasswordPolicy();
    }
}

public sealed class RegisterUserHandler : IRequestHandler<RegisterUserCommand, Result<RegisterUserAuthResult>>
{
    private readonly IdentityDbContext _dbContext;
    private readonly IPublisher _publisher;
    private readonly IOtpService _otpService;
    private readonly IEmailVerificationTokenGenerator _emailVerificationTokenGenerator;
    private readonly IUserPasswordHasher _passwordHasher;


    public RegisterUserHandler(
        IdentityDbContext dbContext,
        IMediator mediator,
        IOtpService otpService,
        IEmailVerificationTokenGenerator emailVerificationTokenGenerator,
        IUserPasswordHasher passwordHasher)
    {
        _dbContext = dbContext;
        _publisher = mediator;
        _otpService = otpService;
        _emailVerificationTokenGenerator = emailVerificationTokenGenerator;
        _passwordHasher = passwordHasher;

    }

    public async Task<Result<RegisterUserAuthResult>> Handle(
        RegisterUserCommand request,
        CancellationToken cancellationToken)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var emailExists = await _dbContext.Users
            .AnyAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (emailExists)
        {
            return Result.Failure<RegisterUserAuthResult>(
                Error.Conflict("This email address is already in use"));
        }

        var user = new User
        {
            Id = Guid.NewGuid(),
            Username = request.Username.Trim(),
            Email = normalizedEmail,
            GeminiApiKeyEncrypted = string.Empty,
            CreatedAt = DateTimeOffset.UtcNow,
            EmailConfirmed = false,
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

        _dbContext.Users.Add(user);
        await _dbContext.SaveChangesAsync(cancellationToken);

        var otpGenerationResult = await _otpService.GenerateCodeAsync(
            user.Id,
            OtpPurpose.EmailVerification,
            cancellationToken);

        var userRegisteredEvent = new UserRegisteredIntegrationEvent(
            Email: user.Email,
            Username: user.Username,
            Code: otpGenerationResult.Code,
            ExpiresAt: otpGenerationResult.ExpiresAt
        );

        await _publisher.Publish(userRegisteredEvent, cancellationToken);

        var token = _emailVerificationTokenGenerator.Generate(user.Id, otpGenerationResult.ExpiresAt);

        return Result.Success(new RegisterUserAuthResult(user.Id, token, otpGenerationResult.ExpiresAt));
    }
}
