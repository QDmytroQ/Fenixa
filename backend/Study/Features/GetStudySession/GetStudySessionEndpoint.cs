using MediatR;
using Shared.Abstractions;

namespace Study.Features.GetStudySession;

public static class GetStudySessionEndpoint
{
    public static RouteGroupBuilder MapGetStudySessionEndpoint(this RouteGroupBuilder group)
    {
        group.MapGet("/sessions", async (
            string activeLanguagePair,
            int maxCards,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var query = new GetStudySessionQuery(
                currentUser.UserId,
                activeLanguagePair,
                maxCards <= 10 ? 20 : maxCards);

            var response = await mediator.Send(query, cancellationToken);
            return Results.Ok(response);
        })
        .RequireAuthorization();

        return group;
    }
}
