using MediatR;
using Shared.Abstractions;
using Shared.Api;
using Shared.Extensions;

namespace Content.Features.CloneDeck;

public sealed record CloneDeckRequest(
    string? NewDeckName);

public static class CloneDeckEndpoint
{
    public static RouteGroupBuilder MapClonePublicDeckEndpoint(this RouteGroupBuilder group)
    {
        group.MapPost("/decks/{sourceDeckId:guid}/copies", async (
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
            return response.ToHttpResult(val => Results.Created($"{ApiRoutes.ContentBase}/decks/{val.NewDeckId}", val));
        })
        .RequireAuthorization();

        return group;
    }
}
