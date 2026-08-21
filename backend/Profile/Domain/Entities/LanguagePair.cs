namespace Profile.Domain.Entities;

public sealed class LanguagePair
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string LearningLanguage { get; set; } = string.Empty;
    public string TranslationLanguage { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; }
}
