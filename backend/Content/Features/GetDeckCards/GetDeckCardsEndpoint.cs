using MediatR;
using Shared.Abstractions;
using Shared.Extensions;

namespace Content.Features.GetDeckCards;

public sealed record GetDeckCardsRequest(
    int Page = 1,
    int PageSize = 20,
    string? ActiveLanguagePair = null);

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
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var query = new GetDeckCardsQuery(
                currentUser.UserId,
                deckId,
                request.Page,
                request.PageSize,
                request.ActiveLanguagePair);

            var result = await mediator.Send(query, cancellationToken);
            return result.ToHttpResult(Results.Ok);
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
