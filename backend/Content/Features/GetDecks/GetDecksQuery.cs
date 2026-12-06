using MediatR;
using Shared.OperationResults;

namespace Content.Features.GetDecks;

public sealed record GetDecksQuery(
    Guid? UserId,
    string? Visibility,
    string? SearchTerm,
    string? Category,
    int Page,
    int PageSize) : IRequest<Result<GetDecksResponse>>;

public sealed record DeckSummaryDto(
    Guid Id,
    string Name,
    string ActiveLanguagePair,
    bool IsMain,
    bool IsPublic,
    int CardCount);

public sealed record GetDecksResponse(
    IReadOnlyList<DeckSummaryDto> Decks,
    int TotalCount,
    int Page,
    int PageSize);
