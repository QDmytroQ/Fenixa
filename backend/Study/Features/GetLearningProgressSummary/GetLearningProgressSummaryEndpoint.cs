using MediatR;
using Shared.Abstractions;

namespace Study.Features.GetStudyCardCounts;

public static class GetLearningProgressSummaryEndpoint
{
    public static RouteGroupBuilder MapGetStudyCardCountsEndpoint(this RouteGroupBuilder group)
    {
        group.MapGet("/learning-progress-summary", async (
            string activeLanguagePair,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var query = new GetLearningProgressSummaryQuery(currentUser.UserId, activeLanguagePair);
            var response = await mediator.Send(query, cancellationToken);
            return Results.Ok(response);
        })
        .RequireAuthorization();

        return group;
    }
}
