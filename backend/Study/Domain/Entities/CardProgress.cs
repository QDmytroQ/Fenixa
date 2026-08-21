using Study.Domain.Enums;

namespace Study.Domain.Entities;

public class CardProgress
{
    public Guid UserId { get; set; }
    public Guid CardId { get; set; }
    public string ActiveLanguagePair { get; set; } = string.Empty;
    public CardDirection Direction { get; set; }
    public CardStatus Status { get; set; }
    public int? Step { get; set; }
    public DateTimeOffset NextReviewDate { get; set; }
    public DateTimeOffset? LastReviewedAt { get; set; }
    public double? Stability { get; set; }
    public double? Difficulty { get; set; }
}
