using MediatR;
using Shared.Abstractions;
using Shared.Extensions;

namespace Content.Features.GetCardById;

public static class GetCardByIdEndpoint
{
    public static RouteGroupBuilder MapGetCardByIdEndpoint(this RouteGroupBuilder group)
    {
        group.MapGet("/cards/{cardId:guid}", async (
            Guid cardId,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var result = await mediator.Send(new GetCardByIdQuery(currentUser.UserId, cardId), cancellationToken);
            return result.ToHttpResult(Results.Ok);
        })
        .RequireAuthorization();

        return group;
    }
}
