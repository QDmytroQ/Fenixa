namespace Profile.Domain.Constants;

public static class SupportedLanguages
{
    public static readonly IReadOnlySet<string> All = new HashSet<string>(StringComparer.Ordinal)
    {
        "en",
        "fr",
        "uk"
    };

    public static bool IsSupported(string? code) =>
        !string.IsNullOrEmpty(code) && All.Contains(code);

    public static bool TryParseSupportedPair(
        string? pair,
        out string learningLanguage,
        out string translationLanguage)
    {
        learningLanguage = string.Empty;
        translationLanguage = string.Empty;

        if (string.IsNullOrEmpty(pair))
        {
            return false;
        }

        var parts = pair.Split('_');
        if (parts.Length != 2
            || !IsSupported(parts[0])
            || !IsSupported(parts[1])
            || string.Equals(parts[0], parts[1], StringComparison.Ordinal))
        {
            return false;
        }

        learningLanguage = parts[0];
        translationLanguage = parts[1];
        return true;
    }

    public static bool BelongsToPair(string? languageCode, string? pair) =>
        IsSupported(languageCode)
        && TryParseSupportedPair(pair, out var learning, out var translation)
        && (languageCode == learning || languageCode == translation);
}
