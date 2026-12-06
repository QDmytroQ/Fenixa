namespace Content.Features.Shared;

public interface ICardCommand
{
    Guid UserId { get; }
    Guid DeckId { get; }
    string? ContextExample { get; }
    string? ImageUrl { get; }
    IReadOnlyList<string>? TagNames { get; }
}
