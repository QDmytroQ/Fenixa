using MediatR;
using Shared.Abstractions;

namespace Content.Features.CloneDeck;

public sealed record CloneDeckRequest(
    string? NewDeckName);

public static class CloneDeckEndpoint
{
    public static RouteGroupBuilder MapClonePublicDeckEndpoint(this RouteGroupBuilder group)
    {
        group.MapPost("/decks/{sourceDeckId:guid}/clone", async (
            Guid sourceDeckId,
            CloneDeckRequest request,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var command = new CloneDeckCommand(currentUser.UserId, sourceDeckId, request.NewDeckName);
            var response = await mediator.Send(command, cancellationToken);
            return Results.Created($"/api/content/decks/{response.Value.NewDeckId}", response);
        })
        .RequireAuthorization();

        return group;
    }
}
