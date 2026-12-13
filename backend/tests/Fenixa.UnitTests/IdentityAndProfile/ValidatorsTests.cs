using Identity.Features.RegisterUser;
using Profile.Features.CompleteOnboarding;
using Profile.Features.LanguagePairs;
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
    // Valid
    [InlineData("en_uk", "uk", true)]
    [InlineData("en_uk", "en", true)]
    [InlineData("fr_en", "fr", true)]
    [InlineData("fr_en", "en", true)]
    // Unsupported codes / pair mismatch
    [InlineData("de_uk", "uk", false)]
    [InlineData("en_es", "en", false)]
    [InlineData("en_uk", "fr", false)]
    [InlineData("en_uk", "de", false)]
    // Invalid formats & duplicates
    [InlineData("en_en", "en", false)]
    [InlineData("enuk", "uk", false)]
    [InlineData("EN_UK", "uk", false)]
    [InlineData("", "uk", false)]
    public void CompleteOnboardingCommandValidator_ValidatesLanguagePairAndAppLanguageRules(
        string pair,
        string appLanguage,
        bool expectedValid)
    {
        var validator = new CompleteOnboardingCommandValidator();
        var command = new CompleteOnboardingCommand(
            Guid.NewGuid(),
            "Europe/Kyiv",
            "dark",
            appLanguage,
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
    [InlineData(null, null, null, true)]
    [InlineData("light", null, "uk_en", true)]
    [InlineData("sepia", null, null, false)]
    // AppLanguage checks
    [InlineData(null, "en", null, true)]
    [InlineData(null, "fr", null, true)]
    [InlineData(null, "uk", null, true)]
    [InlineData(null, "de", null, false)]
    [InlineData(null, "EN", null, false)]
    [InlineData(null, "", null, false)]
    // ActiveLanguagePair checks
    [InlineData(null, null, "en_en", false)]
    [InlineData(null, null, "invalid", false)]
    [InlineData(null, null, "de_uk", false)]
    // Simultaneous (AppLanguage, ActiveLanguagePair) membership checks
    [InlineData(null, "fr", "en_uk", false)]
    [InlineData(null, "en", "en_uk", true)]
    [InlineData(null, "uk", "en_uk", true)]
    public void UpdateSettingsCommandValidator_ValidatesThemeAppLanguageAndLanguagePairWhenPresent(
        string? theme,
        string? appLanguage,
        string? pair,
        bool expectedValid)
    {
        var validator = new UpdateSettingsCommandValidator();
        var command = new UpdateSettingsCommand(Guid.NewGuid(), null, theme, appLanguage, pair, null);

        Assert.Equal(expectedValid, validator.Validate(command).IsValid);
    }

    [Theory]
    [InlineData("en", "uk", true)]
    [InlineData("fr", "en", true)]
    [InlineData("de", "uk", false)]
    [InlineData("en", "pl", false)]
    [InlineData("EN", "uk", false)]
    [InlineData("uk", "uk", false)]
    [InlineData("", "uk", false)]
    public void CreateLanguagePairCommandValidator_ValidatesSupportedDistinctLanguages(
        string learningLanguage,
        string translationLanguage,
        bool expectedValid)
    {
        var validator = new CreateLanguagePairCommandValidator();
        var command = new CreateLanguagePairCommand(Guid.NewGuid(), learningLanguage, translationLanguage);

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
