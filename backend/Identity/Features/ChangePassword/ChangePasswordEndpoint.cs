using Identity.Domain;
using Identity.Infrastructure;
using MediatR;
using Shared.Abstractions;
using Shared.Extensions;

namespace Identity.Features.ChangePassword;

public sealed record ChangePasswordRequest(
    string CurrentPassword,
    string NewPassword,
    string ConfirmNewPassword);

public static class ChangePasswordEndpoint
{
    public static RouteGroupBuilder MapChangePasswordEndpoint(this RouteGroupBuilder group)
    {
        group.MapPut("/users/me/password", async (
            ChangePasswordRequest request,
            IMediator mediator,
            ICurrentUserContext currentUser,
            IAuthCookieWriter authCookieWriter,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var command = new ChangePasswordCommand(
                currentUser.UserId,
                request.CurrentPassword,
                request.NewPassword,
                request.ConfirmNewPassword);

            var result = await mediator.Send(command, cancellationToken);

            return result.ToHttpResult(auth =>
            {
                authCookieWriter.ClearAll();
                authCookieWriter.Append(
                    auth.AccessToken,
                    auth.AccessExpires,
                    auth.RawRefreshToken,
                    auth.RefreshExpires);

                return Results.Ok(new AuthStateResponse(AuthStates.Authenticated));
            });
        })
        .RequireAuthorization();

        return group;
    }
}
