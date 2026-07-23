using MediatR;
using Shared.OperationResults;

namespace Content.Features.CreateDeck;

public sealed record CreateDeckCommand(
    Guid UserId,
    string Name,
    string TargetLanguage,
    bool IsPublic) : IRequest<Result<CreateDeckResponse>>;

public sealed record CreateDeckResponse(Guid DeckId);
