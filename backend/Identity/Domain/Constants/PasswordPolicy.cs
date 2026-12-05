namespace Identity.Domain.Constants;

/// <summary>
/// Centralized password complexity and length rules for user accounts.
/// </summary>
public static class PasswordPolicy
{
    public const int MinLength = 8;
    public const int MaxLength = 24;
    public const string AllowedSpecialCharacters = "!@#$%";
    public const string AllowedCharacterSetPattern = "^[A-Za-z0-9!@#$%]+$";
}
