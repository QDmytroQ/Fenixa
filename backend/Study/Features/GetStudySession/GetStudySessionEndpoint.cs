using MediatR;
using Shared.Abstractions;
using Shared.Extensions;

namespace Study.Features.GetStudySession;

public static class GetStudySessionEndpoint
{
    public static RouteGroupBuilder MapGetStudySessionEndpoint(this RouteGroupBuilder group)
    {
        group.MapGet("/sessions", async (
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken,
            string? activeLanguagePair = null,
            int? maxCards = null) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var resolvedMaxCards = maxCards.HasValue && maxCards.Value <= 0
                ? maxCards.Value
                : Math.Min(maxCards ?? 12, 12);

            var query = new GetStudySessionQuery(
                currentUser.UserId,
                activeLanguagePair ?? string.Empty,
                resolvedMaxCards);

            var result = await mediator.Send(query, cancellationToken);
            return result.ToHttpResult(Results.Ok);
        })
        .RequireAuthorization();

        return group;
    }
}
