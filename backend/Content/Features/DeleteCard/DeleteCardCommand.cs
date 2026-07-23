using MediatR;
using Shared.OperationResults;

namespace Content.Features.DeleteCard;

public sealed record DeleteCardCommand(
    Guid UserId,
    Guid DeckId,
    Guid CardId) : IRequest<Result>;
