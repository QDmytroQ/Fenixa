
using MediatR;
using Shared.Abstractions;

namespace Content.Features.GetDeckCards;

public sealed record GetDeckCardsRequest(
    int Page,
    int PageSize
);
public static class GetDeckCardsEndpoint
{
    public static RouteGroupBuilder MapGetDeckCardsEndpoint(this RouteGroupBuilder group)
    {
        var getCardsDelegate = async (
            Guid? deckId,
            [AsParameters] GetDeckCardsRequest request,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty) return Results.Unauthorized();

            var query = new GetDeckCardsQuery(currentUser.UserId, deckId, request.Page, request.PageSize);
            var response = await mediator.Send(query, cancellationToken);

            return Results.Ok(response);
        };

        group.MapGet("/decks/{deckId:guid}/cards",
            async (Guid deckId, [AsParameters] GetDeckCardsRequest request, IMediator mediator, ICurrentUserContext currentUser, CancellationToken cancellationToken)
                => await getCardsDelegate(deckId, request, mediator, currentUser, cancellationToken))
        .RequireAuthorization();

        group.MapGet("/decks/default/cards",
            async ([AsParameters] GetDeckCardsRequest request, IMediator mediator, ICurrentUserContext currentUser, CancellationToken cancellationToken)
                => await getCardsDelegate(null, request, mediator, currentUser, cancellationToken))
        .RequireAuthorization();

        return group;
    }
}
