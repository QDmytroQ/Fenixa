using MediatR;
using Shared.Abstractions;
using Shared.Api;
using Shared.Extensions;

namespace Content.Features.CreateDeck;

public sealed record CreateDeckRequest(string Name, string ActiveLanguagePair, bool IsPublic);

public static class CreateDeckEndpoint
{
    public static RouteGroupBuilder MapCreateDeckEndpoint(this RouteGroupBuilder group)
    {
        group.MapPost("/decks", async (
            CreateDeckRequest request,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var command = new CreateDeckCommand(
                currentUser.UserId,
                request.Name,
                request.ActiveLanguagePair,
                request.IsPublic);

            var response = await mediator.Send(command, cancellationToken);

            return response.ToHttpResult(card =>
            {
                return Results.Created($"{ApiRoutes.ContentBase}/decks/{card.DeckId}", card.DeckId);
            });
        }).RequireAuthorization();

        return group;
    }
}
