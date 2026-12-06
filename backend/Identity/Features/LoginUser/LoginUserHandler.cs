using FluentValidation;
using Identity.Domain;
using Identity.Infrastructure;
using Identity.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Domain.Enums;
using Shared.Messaging.IntegrationEvents;
using Shared.OperationResults;

namespace Identity.Features.LoginUser;

public sealed class LoginUserCommandValidator : AbstractValidator<LoginUserCommand>
{
    public LoginUserCommandValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Password).NotEmpty();
    }
}

public sealed class LoginUserHandler : IRequestHandler<LoginUserCommand, Result<LoginUserAuthResult>>
{
    private readonly IdentityDbContext _dbContext;
    private readonly IPublisher _publisher;
    private readonly IUserPasswordHasher _passwordHasher;
    private readonly IOtpService _otpService;
    private readonly ITwoFactorTokenGenerator _twoFactorTokenGenerator;
    private readonly IEmailVerificationTokenGenerator _emailVerificationTokenGenerator;

    public LoginUserHandler(
        IdentityDbContext dbContext,
        IMediator mediator,
        IUserPasswordHasher passwordHasher,
        IOtpService otpService,
        IEmailVerificationTokenGenerator emailVerificationTokenGenerator,
        ITwoFactorTokenGenerator twoFactorTokenGenerator)
    {
        _dbContext = dbContext;
        _publisher = mediator;
        _passwordHasher = passwordHasher;
        _otpService = otpService;
        _twoFactorTokenGenerator = twoFactorTokenGenerator;
        _emailVerificationTokenGenerator = emailVerificationTokenGenerator;
    }

    public async Task<Result<LoginUserAuthResult>> Handle(LoginUserCommand request, CancellationToken cancellationToken)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var user= await _dbContext.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (user == null)
        {
            return Result.Failure<LoginUserAuthResult>(
                new Error("InvalidCredentials", "Invalid email or password.", ErrorType.Unauthorized));
        }

        var isPasswordValid = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.Password   
        );

        if (!isPasswordValid)
        {
            return Result.Failure<LoginUserAuthResult>(
                new Error("InvalidCredentials", "Invalid email or password.", ErrorType.Unauthorized));
        }

        if (!user.EmailConfirmed)
        {
            var otpGenerationResult = await _otpService.GenerateCodeAsync(
                user.Id,
                OtpPurpose.EmailVerification,
                cancellationToken);

            var emailVerificationChallengeInitiatedEvent = new EmailVerificationChallengeInitiatedIntegrationEvent(
                Email: user.Email,
                Username: user.Username,
                Code: otpGenerationResult.Code,
                ExpiresAt: otpGenerationResult.ExpiresAt
            );

            await _publisher.Publish(emailVerificationChallengeInitiatedEvent, cancellationToken);

            var emailConfirmationToken = _emailVerificationTokenGenerator.Generate(user.Id, otpGenerationResult.ExpiresAt);

            return Result.Success(new LoginUserAuthResult(
                UserId: user.Id,
                Status: LoginFlowStatus.RequiresEmailConfirmation,
                EmailConfirmationToken: emailConfirmationToken,
                ExpiresAt: otpGenerationResult.ExpiresAt
            ));
        }
        else
        {
            var otpGenerationResult = await _otpService.GenerateCodeAsync(
                user.Id,
                OtpPurpose.TwoFactorAuth,
                cancellationToken);

            var tfaInitiatedEvent = new TwoFactorChallengeInitiatedIntegrationEvent(
                Email: user.Email,
                Username: user.Username,
                Code: otpGenerationResult.Code,
                ExpiresAt: otpGenerationResult.ExpiresAt
            );

            await _publisher.Publish(tfaInitiatedEvent, cancellationToken);

            var twoFactorToken = _twoFactorTokenGenerator.Generate(user.Id, otpGenerationResult.ExpiresAt);

            return Result.Success(new LoginUserAuthResult(
                UserId: user.Id,
                Status: LoginFlowStatus.RequiresTwoFactor,
                TwoFactorToken: twoFactorToken,
                ExpiresAt: otpGenerationResult.ExpiresAt
            ));
        }
    }
}
