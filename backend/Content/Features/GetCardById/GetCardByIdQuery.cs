using MediatR;
using Shared.OperationResults;

namespace Content.Features.GetCardById;

public sealed record GetCardByIdQuery(Guid UserId, Guid CardId) : IRequest<Result<GetCardByIdResponse>>;

public sealed record GetCardByIdResponse(
    Guid Id,
    Guid DeckId,
    string FrontText,
    string BackText,
    string ContextExample,
    string AudioUrl,
    string ImageUrl,
    IReadOnlyList<string> Tags);
