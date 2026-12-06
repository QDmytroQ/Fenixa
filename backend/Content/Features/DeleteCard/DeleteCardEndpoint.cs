using MediatR;
using Shared.Abstractions;
using Shared.Extensions;

namespace Content.Features.DeleteCard;

public static class DeleteCardEndpoint
{
    public static RouteGroupBuilder MapDeleteCardEndpoint(this RouteGroupBuilder group)
    {
        group.MapDelete("/decks/{deckId:guid}/cards/{cardId:guid}", async (
            Guid deckId,
            Guid cardId,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var command = new DeleteCardCommand(currentUser.UserId, deckId, cardId);
            var result = await mediator.Send(command, cancellationToken);

            return result.ToHttpResult(Results.NoContent);
        })
        .RequireAuthorization();

        return group;
    }
}
