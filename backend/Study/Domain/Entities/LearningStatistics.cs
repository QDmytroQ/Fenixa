namespace Study.Domain.Entities;

public class LearningStatistics
{
    public Guid UserId { get; set; }
    public string ActiveLanguagePair { get; set; } = string.Empty;
    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public int LearnedCards { get; set; }
    public int ReviewedCards { get; set; }
}
