using MediatR;
using Shared.Abstractions;
using Study.Domain.Enums;
using System.Text.Json.Serialization;

namespace Study.Features.ReviewCard;

public sealed record ReviewCardsRequest(List<CardReviewItem> Reviews);

public sealed record CardReviewItem(Guid CardId, CardDirection Direction,ReviewRating Rating);

public static class ReviewCardsEndpointExtensions
{
    public static RouteGroupBuilder MapReviewCardsEndpoint(this RouteGroupBuilder group)
    {
        group.MapPost("/reviews", async (
            ReviewCardsRequest request,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var command = new ReviewCardsCommand(currentUser.UserId, request.Reviews);
            var response = await mediator.Send(command, cancellationToken);

            return Results.Ok(response);
        })
        .RequireAuthorization();

        return group;
    }
}
