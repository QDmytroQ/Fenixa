using MediatR;
using Shared.OperationResults;

namespace Content.Features.GetUserDecks;

public sealed record GetUserDecksQuery(Guid UserId) : IRequest<Result<GetUserDecksResponse>>;

public sealed record DeckSummaryDto(
    Guid Id,
    string Name,
    string TargetLanguage,
    bool IsPublic,
    int CardCount);

public sealed record GetUserDecksResponse(IReadOnlyList<DeckSummaryDto> Decks);
