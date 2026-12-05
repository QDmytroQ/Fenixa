namespace Identity.Domain.Entities;

public class RefreshToken
{
    public Guid Id { get; init; }
    public Guid UserId { get; init; }
    public string Token { get; init; } = string.Empty;
    public bool IsValid { get; set; }
    public DateTimeOffset Created { get; init; }
    public DateTimeOffset Expires { get; init; }
    public DateTimeOffset? RevokedAt { get; set; }
    public string? RevocationReason { get; set; }
    public User User { get; set; } = null!;

    /// <summary>
    /// Marks this refresh token as revoked at the given timestamp for the specified reason.
    /// </summary>
    public void Revoke(DateTimeOffset revokedAt, string reason)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(reason);
        IsValid = false;
        RevokedAt = revokedAt;
        RevocationReason = reason;
    }
}
