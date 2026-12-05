namespace Identity.Domain.Constants;

/// <summary>
/// Standard reasons recorded when revoking a refresh token.
/// </summary>
public static class RefreshTokenRevocationReasons
{
    public const string Rotated = "Rotated";
    public const string PasswordChanged = "PasswordChanged";
    public const string LoggedOut = "LoggedOut";
    public const string ReuseDetected = "ReuseDetected";
}
