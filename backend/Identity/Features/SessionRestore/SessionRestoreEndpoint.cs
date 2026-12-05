using Identity.Domain;
using Identity.Infrastructure;
using MediatR;
using Microsoft.AspNetCore.Authentication;

namespace Identity.Features.RefreshToken;

public static class SessionRestoreEndpoint
{
    public static RouteGroupBuilder MapSessionRestoreEndpoint(this RouteGroupBuilder group)
    {
        group.MapPost("/sessions/current/restore", async (
            IMediator mediator,
            IAuthCookieWriter authCookieWriter,
            HttpContext httpContext,
            CancellationToken cancellationToken) =>
        {
            if (httpContext.User.Identity?.IsAuthenticated == true)
            {
                return Results.Ok(new AuthStateResponse(AuthStates.Authenticated));
            }

            var emailVerification = await httpContext.AuthenticateAsync(IdentityAuthenticationSchemes.EmailVerification);
            if (emailVerification.Succeeded)
            {
                return Results.Ok(new AuthStateResponse(AuthStates.RequiresVerification));
            }

            var twoFactor = await httpContext.AuthenticateAsync(IdentityAuthenticationSchemes.TwoFactor);
            if (twoFactor.Succeeded)
            {
                return Results.Ok(new AuthStateResponse(AuthStates.RequiresTwoFactor));
            }

            var refreshToken = httpContext.Request.Cookies[IdentityCookieWriter.RefreshTokenCookieName];
            if (string.IsNullOrWhiteSpace(refreshToken))
            {
                authCookieWriter.ClearAll();
                return Results.Ok(new AuthStateResponse(AuthStates.Unauthenticated));
            }

            var command = new RefreshTokenCommand(refreshToken);
            var result = await mediator.Send(command, cancellationToken);

            if (result.IsFailure)
            {
                authCookieWriter.ClearAll();
                return Results.Json(
                    new { result.Error.Code, result.Error.Message },
                    statusCode: StatusCodes.Status401Unauthorized);
            }

            var auth = result.Value;
            authCookieWriter.ClearAll();
            authCookieWriter.Append(
                auth.AccessToken,
                auth.AccessExpires,
                auth.RawRefreshToken,
                auth.RefreshExpires);

            return Results.Ok(new AuthStateResponse(AuthStates.Authenticated));
        });

        return group;
    }
}
