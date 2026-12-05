using FluentValidation;
using Identity.Domain.Constants;

namespace Identity.Features.Common;

/// <summary>
/// Reusable FluentValidation rules enforcing <see cref="PasswordPolicy"/>.
/// </summary>
public static class PasswordValidationExtensions
{
    public static IRuleBuilderOptions<T, string> ApplyPasswordPolicy<T>(
        this IRuleBuilder<T, string> ruleBuilder)
    {
        return ruleBuilder
            .NotEmpty()
            .MinimumLength(PasswordPolicy.MinLength)
            .MaximumLength(PasswordPolicy.MaxLength)
            .Matches(PasswordPolicy.AllowedCharacterSetPattern)
            .WithMessage($"Password may only contain letters, digits, and symbols {PasswordPolicy.AllowedSpecialCharacters}.")
            .Must(p => p is not null && p.Any(char.IsUpper))
            .WithMessage("Password must contain at least one uppercase letter.")
            .Must(p => p is not null && p.Any(char.IsLower))
            .WithMessage("Password must contain at least one lowercase letter.")
            .Must(p => p is not null && p.Any(char.IsDigit))
            .WithMessage("Password must contain at least one digit.")
            .Must(p => p is not null && p.Any(c => PasswordPolicy.AllowedSpecialCharacters.Contains(c)))
            .WithMessage($"Password must contain at least one symbol from {PasswordPolicy.AllowedSpecialCharacters}.");
    }
}
