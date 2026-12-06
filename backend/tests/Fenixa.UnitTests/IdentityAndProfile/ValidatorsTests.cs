using Identity.Features.RegisterUser;
using Profile.Features.CompleteOnboarding;
using Profile.Features.UpdateSettings;
using Study.Features.ReviewCard;

namespace Fenixa.UnitTests.IdentityAndProfile;

public sealed class ValidatorsTests
{
    [Theory]
    [InlineData("Valid1!Pass", true)]
    [InlineData("Short1!", false)]
    [InlineData("nouppercase1!", false)]
    [InlineData("NOLOWERCASE1!", false)]
    [InlineData("NoDigits!Pass", false)]
    [InlineData("NoSpecial123", false)]
    [InlineData("Forbidden^Char1!", false)]
    public void RegisterUserCommandValidator_EnforcesPasswordPolicy(string password, bool expectedValid)
    {
        var validator = new RegisterUserCommandValidator();
        var command = new RegisterUserCommand("tester", "tester@example.com", password);

        var result = validator.Validate(command);

        Assert.Equal(expectedValid, result.IsValid);
    }

    [Theory]
    [InlineData("en_uk", true)]
    [InlineData("fr_en", true)]
    [InlineData("en_en", false)]
    [InlineData("enuk", false)]
    [InlineData("EN_UK", false)]
    [InlineData("eng_ukr", false)]
    [InlineData("", false)]
    public void CompleteOnboardingCommandValidator_ValidatesLanguagePairFormatAndDistinctness(string pair, bool expectedValid)
    {
        var validator = new CompleteOnboardingCommandValidator();
        var command = new CompleteOnboardingCommand(
            Guid.NewGuid(),
            "Europe/Kyiv",
            "dark",
            "uk",
            pair,
            "09:00");

        var result = validator.Validate(command);

        Assert.Equal(expectedValid, result.IsValid);
    }

    [Theory]
    [InlineData("system", true)]
    [InlineData("light", true)]
    [InlineData("dark", true)]
    [InlineData("Dark", false)]
    [InlineData("sepia", false)]
    [InlineData("", false)]
    public void CompleteOnboardingCommandValidator_ValidatesThemeEnum(string theme, bool expectedValid)
    {
        var validator = new CompleteOnboardingCommandValidator();
        var command = new CompleteOnboardingCommand(
            Guid.NewGuid(),
            "Europe/Kyiv",
            theme,
            "uk",
            "en_uk",
            "09:00");

        Assert.Equal(expectedValid, validator.Validate(command).IsValid);
    }

    [Theory]
    [InlineData(null, null, true)]
    [InlineData("light", "uk_en", true)]
    [InlineData("sepia", null, false)]
    [InlineData(null, "en_en", false)]
    [InlineData(null, "invalid", false)]
    public void UpdateSettingsCommandValidator_ValidatesThemeAndLanguagePairWhenPresent(
        string? theme,
        string? pair,
        bool expectedValid)
    {
        var validator = new UpdateSettingsCommandValidator();
        var command = new UpdateSettingsCommand(Guid.NewGuid(), null, theme, null, pair, null);

        Assert.Equal(expectedValid, validator.Validate(command).IsValid);
    }

    [Fact]
    public void ReviewCardCommandValidator_RejectsEmptyReviewsOrEmptyUser()
    {
        var validator = new ReviewCardCommandValidator();

        var invalid = new ReviewCardsCommand(Guid.Empty, []);
        Assert.False(validator.Validate(invalid).IsValid);
    }
}
