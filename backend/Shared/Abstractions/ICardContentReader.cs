namespace Shared.Abstractions;

public interface ICardContentReader
{
    Task<IReadOnlyList<CardContentDetails>> GetByIdsAsync(
        IReadOnlyList<Guid> cardIds,
        CancellationToken cancellationToken);
}

public sealed record CardContentDetails(
    Guid CardId,
    string FrontText,
    string BackText,
    string ContextExample,
    string AudioUrl,
    string ImageUrl);
