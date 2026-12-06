using MediatR;
using Shared.Abstractions;
using Shared.Extensions;

namespace Content.Features.DeleteDeck;

public static class DeleteDeckEndpoint
{
    public static RouteGroupBuilder MapDeleteDeckEndpoint(this RouteGroupBuilder group)
    {
        group.MapDelete("/decks/{deckId:guid}", async (
            Guid deckId,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var command = new DeleteDeckCommand(currentUser.UserId, deckId);
            var result = await mediator.Send(command, cancellationToken);
            return result.ToHttpResult(Results.NoContent);
        })
        .RequireAuthorization();

        return group;
    }
}
