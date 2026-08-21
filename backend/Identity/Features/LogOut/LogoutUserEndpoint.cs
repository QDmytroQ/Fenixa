using MediatR;
using Identity.Infrastructure;
using Identity.Domain;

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
                if (!string.IsNullOrWhiteSpace(refreshToken))
                {
                    var command = new LogoutUserCommand(refreshToken);
                    await mediator.Send(command, cancellationToken);
                }

                authCookieWriter.ClearAll();
                return Results.Ok(new AuthStateResponse(AuthStates.Unauthenticated));
            });

            return group;
        }
    }
}

