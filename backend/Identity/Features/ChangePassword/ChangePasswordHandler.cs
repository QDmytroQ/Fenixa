using FluentValidation;
using Identity.Domain.Constants;
using Identity.Domain.Entities;
using Identity.Features.Common;
using Identity.Infrastructure;
using Identity.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.OperationResults;

namespace Identity.Features.ChangePassword;

public sealed class ChangePasswordCommandValidator : AbstractValidator<ChangePasswordCommand>
{
    public ChangePasswordCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.CurrentPassword).NotEmpty();

        RuleFor(x => x.NewPassword)
            .ApplyPasswordPolicy()
            .NotEqual(x => x.CurrentPassword)
            .When(x => !string.IsNullOrEmpty(x.CurrentPassword), ApplyConditionTo.CurrentValidator)
            .WithMessage("New password must be different from the current password.");

        RuleFor(x => x.ConfirmNewPassword)
            .NotEmpty()
            .Equal(x => x.NewPassword)
            .WithMessage("Passwords do not match.");
    }
}

/// <summary>
/// Handles authenticated password changes by verifying the current password,
/// revoking all active refresh tokens, updating the password hash, and issuing a fresh session atomically.
/// </summary>
public sealed class ChangePasswordHandler : IRequestHandler<ChangePasswordCommand, Result<ChangePasswordAuthResult>>
{
    private readonly IdentityDbContext _dbContext;
    private readonly IUserPasswordHasher _passwordHasher;
    private readonly IRefreshTokenGenerator _refreshTokenGenerator;
    private readonly IAccessTokenGenerator _accessTokenGenerator;

    public ChangePasswordHandler(
        IdentityDbContext dbContext,
        IUserPasswordHasher passwordHasher,
        IRefreshTokenGenerator refreshTokenGenerator,
        IAccessTokenGenerator accessTokenGenerator)
    {
        _dbContext = dbContext;
        _passwordHasher = passwordHasher;
        _refreshTokenGenerator = refreshTokenGenerator;
        _accessTokenGenerator = accessTokenGenerator;
    }

    public async Task<Result<ChangePasswordAuthResult>> Handle(
        ChangePasswordCommand request,
        CancellationToken cancellationToken)
    {
        var user = await _dbContext.Users
            .FirstOrDefaultAsync(u => u.Id == request.UserId, cancellationToken);

        if (user is null)
        {
            return Result.Failure<ChangePasswordAuthResult>(
                Error.Unauthorized("User not found."));
        }

        var isCurrentPasswordValid = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.CurrentPassword);

        if (!isCurrentPasswordValid)
        {
            return Result.Failure<ChangePasswordAuthResult>(
                new Error("InvalidCurrentPassword", "Current password is incorrect.", ErrorType.Unauthorized));
        }

        var newPasswordHash = _passwordHasher.HashPassword(user, request.NewPassword);
        var refreshTokenPair = _refreshTokenGenerator.Generate();
        var accessToken = _accessTokenGenerator.Generate(user.Id);
        var now = DateTimeOffset.UtcNow;

        await using var tx = await _dbContext.Database.BeginTransactionAsync(cancellationToken);

        await _dbContext.RefreshTokens
            .Where(t => t.UserId == user.Id && t.IsValid)
            .ExecuteUpdateAsync(s => s
                .SetProperty(t => t.IsValid, false)
                .SetProperty(t => t.RevokedAt, now)
                .SetProperty(t => t.RevocationReason, RefreshTokenRevocationReasons.PasswordChanged),
                cancellationToken);

        user.ChangePassword(newPasswordHash);

        var newRefreshToken = new Domain.Entities.RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Token = refreshTokenPair.TokenHash,
            IsValid = true,
            Created = now,
            Expires = refreshTokenPair.Expires
        };

        _dbContext.RefreshTokens.Add(newRefreshToken);
        await _dbContext.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);

        return Result.Success(new ChangePasswordAuthResult(
            accessToken.Token,
            accessToken.Expires,
            refreshTokenPair.RawToken,
            refreshTokenPair.Expires));
    }
}
