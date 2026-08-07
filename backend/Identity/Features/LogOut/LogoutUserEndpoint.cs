using Mediator;
using Identity.Infrastructure;
using Shared.Extensions;

namespace Identity.Features.LogOut
{
    public static class LogoutUserEndpoint
    {
        public static RouteGroupBuilder MapLogoutUserEndpoint(this RouteGroupBuilder group)
        {
            group.MapDelete("/sessions/current", async (
                IMediator mediator,
                IAuthCookieWriter authCookieWriter,
                HttpContext httpContext,
                CancellationToken cancellationToken) =>
            {
                var refreshToken = httpContext.Request.Cookies[IdentityCookieWriter.RefreshTokenCookieName];
                if (string.IsNullOrWhiteSpace(refreshToken))
                {
                    return Results.Unauthorized();
                }

                var command = new LogoutUserCommand(refreshToken);
                var result = await mediator.Send(command, cancellationToken);

                return result.ToHttpResult( () =>
                {
                    authCookieWriter.Clear();

                    return Results.Ok();
                });
            }).RequireAuthorization();

            return group;
        }
    }
}

