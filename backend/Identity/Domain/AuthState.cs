namespace Identity.Domain;

public static class AuthStates
{
    public const string Unauthenticated = "unauthenticated";
    public const string RequiresVerification = "requires_verification";
    public const string RequiresTwoFactor = "requires_2fa";
    public const string Authenticated = "authenticated";
}

public sealed record AuthStateResponse(string State);
