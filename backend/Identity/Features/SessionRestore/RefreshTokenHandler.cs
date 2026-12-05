using Identity.Domain.Constants;
using Identity.Infrastructure;
using Identity.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.OperationResults;

namespace Identity.Features.RefreshToken;

public sealed class RefreshTokenHandler : IRequestHandler<RefreshTokenCommand, Result<RefreshTokenAuthResult>>
{
    private readonly IRefreshTokenGenerator _refreshTokenGenerator;
    private readonly IAccessTokenGenerator _accessTokenGenerator;
    private readonly IdentityDbContext _dbContext;

    public RefreshTokenHandler(
        IRefreshTokenGenerator refreshTokenGenerator,
        IAccessTokenGenerator accessTokenGenerator,
        IdentityDbContext dbContext)
    {
        _refreshTokenGenerator = refreshTokenGenerator;
        _accessTokenGenerator = accessTokenGenerator;
        _dbContext = dbContext;
    }

    public async Task<Result<RefreshTokenAuthResult>> Handle(
        RefreshTokenCommand request,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var tokenHash = _refreshTokenGenerator.HashToken(request.RefreshToken);

        var currentToken = await _dbContext.RefreshTokens
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Token == tokenHash && t.Expires > now, cancellationToken);

        if (currentToken is null)
        {
            return Result.Failure<RefreshTokenAuthResult>(
                Error.Unauthorized("Invalid or expired refresh token"));
        }

        if (!currentToken.IsValid)
        {
            return await HandleRevokedTokenAsync(currentToken.UserId, currentToken.RevocationReason, now, cancellationToken);
        }

        await using var tx = await _dbContext.Database.BeginTransactionAsync(cancellationToken);

        var updatedRows = await _dbContext.RefreshTokens
            .Where(t => t.Id == currentToken.Id && t.IsValid)
            .ExecuteUpdateAsync(s => s
                .SetProperty(t => t.IsValid, false)
                .SetProperty(t => t.RevokedAt, now)
                .SetProperty(t => t.RevocationReason, RefreshTokenRevocationReasons.Rotated),
                cancellationToken);

        if (updatedRows != 1)
        {
            await tx.RollbackAsync(cancellationToken);

            var latestTokenReason = await _dbContext.RefreshTokens
                .AsNoTracking()
                .Where(t => t.Id == currentToken.Id)
                .Select(t => t.RevocationReason)
                .FirstOrDefaultAsync(cancellationToken);

            return await HandleRevokedTokenAsync(currentToken.UserId, latestTokenReason, now, cancellationToken);
        }

        var newRefreshTokenPair = _refreshTokenGenerator.Generate();
        var expirationDate = currentToken.Expires;

        var newRefreshToken = new Domain.Entities.RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = currentToken.UserId,
            Token = newRefreshTokenPair.TokenHash,
            IsValid = true,
            Created = now,
            Expires = expirationDate
        };

        _dbContext.RefreshTokens.Add(newRefreshToken);
        await _dbContext.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);

        var accessToken = _accessTokenGenerator.Generate(currentToken.UserId);

        return Result.Success(new RefreshTokenAuthResult(
            currentToken.UserId,
            accessToken.Token,
            accessToken.Expires,
            newRefreshTokenPair.RawToken,
            expirationDate));
    }

    private async Task<Result<RefreshTokenAuthResult>> HandleRevokedTokenAsync(
        Guid userId,
        string? revocationReason,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        if (revocationReason == RefreshTokenRevocationReasons.Rotated)
        {
            await _dbContext.RefreshTokens
                .Where(t => t.UserId == userId && t.IsValid)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(t => t.IsValid, false)
                    .SetProperty(t => t.RevokedAt, now)
                    .SetProperty(t => t.RevocationReason, RefreshTokenRevocationReasons.ReuseDetected),
                    cancellationToken);

            return Result.Failure<RefreshTokenAuthResult>(
                Error.Unauthorized("Refresh token reuse detected. All sessions revoked."));
        }

        return Result.Failure<RefreshTokenAuthResult>(
            Error.Unauthorized("Refresh token has been revoked."));
    }
}
