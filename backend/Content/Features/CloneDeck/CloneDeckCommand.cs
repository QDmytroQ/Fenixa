using MediatR;
using Shared.OperationResults;

namespace Content.Features.CloneDeck;

public sealed record CloneDeckCommand(
    Guid UserId,
    Guid SourceDeckId,
    string? NewDeckName) : IRequest<Result<ClonePublicDeckResponse>>;

public sealed record ClonePublicDeckResponse(Guid NewDeckId);
