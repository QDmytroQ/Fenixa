using Identity.Infrastructure;
using MediatR;
using Identity.Domain;
using Shared.Abstractions;
using Shared.Extensions;

namespace Identity.Features.TwoFactorAuth
{
    public sealed record TwoFactorAuthRequest(string OtpCode);
    public static class TwoFactorAuthEndpoint
    {
        public static RouteGroupBuilder MapTwoFactorAuthEndpoint(this RouteGroupBuilder group)
        {
            group.MapPost("/two-factor-verifications", async (
                TwoFactorAuthRequest request,
                IMediator mediator,
                IAuthCookieWriter authCookieWriter,
                ICurrentUserContext currentUserContext,
                CancellationToken cancellationToken) =>
            {
                var command = new TwoFactorAuthCommand(currentUserContext.UserId, request.OtpCode);
                var result = await mediator.Send(command, cancellationToken);

                return result.ToHttpResult(auth =>
                {
                    authCookieWriter.ClearAll();
                    authCookieWriter.Append(
                        auth.AccessToken, 
                        auth.AccessExpires, 
                        auth.RawRefreshToken, 
                        auth.RefreshExpires
                    );
                    return Results.Ok(new AuthStateResponse(AuthStates.Authenticated));
                });
            }).RequireAuthorization("TwoFactorAuthOnly");

            return group;
        }
    }
}
