using MediatR;
using Profile.Features.CompleteOnboarding;
using Shared.Abstractions;
using Shared.Extensions;

namespace Profile.Features.GetAppSettings
{
    public static class GetAppSettingsEndpoint
    {
        public static RouteGroupBuilder MapGetAppSettingsEndpoint(this RouteGroupBuilder group)
        {
            group.MapGet("/app-settings", async (
                IMediator mediator,
                ICurrentUserContext currentUser,
                CancellationToken cancellationToken) =>
            {
                if (currentUser.UserId == Guid.Empty)
                {
                    return Results.Unauthorized();
                }

                var query = new GetAppSettingsQuery(currentUser.UserId);
                var result = await mediator.Send(query, cancellationToken);
                return result.ToHttpResult(Results.Ok);
            })
            .RequireAuthorization();

            return group;
        }
    }
}
