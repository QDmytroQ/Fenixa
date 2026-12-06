using Content.Features.Shared;
using MediatR;
using Shared.OperationResults;

namespace Content.Features.UpdateCard;

public sealed record UpdateCardCommand(
    Guid UserId,
    Guid DeckId,
    Guid CardId,
    string? FrontText,
    string? BackText,
    string? ContextExample,
    string? AudioUrl,
    IReadOnlyList<string>? TagNames,
    bool ResetProgress = false,
    string? ImageUrl = null) : IRequest<Result>, ICardCommand;
