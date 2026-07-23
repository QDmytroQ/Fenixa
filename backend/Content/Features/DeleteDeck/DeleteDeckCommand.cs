using MediatR;
using Shared.OperationResults;

namespace Content.Features.DeleteDeck;

public sealed record DeleteDeckCommand(Guid UserId, Guid DeckId) : IRequest<Result>;