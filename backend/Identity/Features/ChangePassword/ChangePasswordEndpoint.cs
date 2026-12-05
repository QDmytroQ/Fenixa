using Identity.Domain;
using Identity.Infrastructure;
using MediatR;
using Shared.Abstractions;
using Shared.Extensions;
using Shared.OperationResults;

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

            if (result.IsFailure)
            {
                if (result.Error.Type == ErrorType.Unauthorized)
                {
                    return Results.Json(
                        new { result.Error.Code, result.Error.Message },
                        statusCode: StatusCodes.Status401Unauthorized);
                }

                return result.ToHttpResult(_ => Results.NoContent());
            }

            var auth = result.Value;
            authCookieWriter.ClearAll();
            authCookieWriter.Append(
                auth.AccessToken,
                auth.AccessExpires,
                auth.RawRefreshToken,
                auth.RefreshExpires);

            return Results.Ok(new AuthStateResponse(AuthStates.Authenticated));
        })
        .RequireAuthorization();

        return group;
    }
}
