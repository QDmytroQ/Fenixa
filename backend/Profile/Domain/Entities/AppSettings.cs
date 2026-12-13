namespace Profile.Domain.Entities;

public class AppSettings
{
    public Guid UserId { get; set; }
    public string Timezone { get; set; } = "UTC";
    public string Theme { get; set; } = "system";
    public string AppLanguage { get; set; } = "en";
    public string ActiveLanguagePair { get; set; } = string.Empty;
    public string DailyReminderTime { get; set; } = "09:00";
    public bool IsOnboardingCompleted { get; set; }

    public void ApplyActiveLanguagePair(string learningLanguage, string translationLanguage)
    {
        ActiveLanguagePair = $"{learningLanguage}_{translationLanguage}";

        if (AppLanguage != learningLanguage && AppLanguage != translationLanguage)
        {
            AppLanguage = translationLanguage;
        }
    }

    public string GetEffectiveAppLanguage()
    {
        if (!IsOnboardingCompleted || string.IsNullOrWhiteSpace(ActiveLanguagePair))
        {
            return AppLanguage;
        }

        var parts = ActiveLanguagePair.Split('_');
        if (parts.Length == 2 && AppLanguage != parts[0] && AppLanguage != parts[1])
        {
            return parts[1];
        }

        return AppLanguage;
    }
}
