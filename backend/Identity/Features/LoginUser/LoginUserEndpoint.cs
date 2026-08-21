using Identity.Infrastructure;
using Identity.Domain;
using MediatR;
using Shared.Extensions;

namespace Identity.Features.LoginUser;

public sealed record LoginUserRequest(string Email, string Password);

public static class LoginUserEndpoint
{
    public static RouteGroupBuilder MapLoginUserEndpoint(this RouteGroupBuilder group)
    {
        group.MapPost("/sessions", async (
            LoginUserRequest request,
            IMediator mediator,
            ITwoFactorAuthCookieWriter twoFactorAuthCookieWriter,
            IEmailVerificationCookieWriter emailConfirmationCookieWriter,
            IAuthCookieWriter authCookieWriter,
            HttpContext httpContext,
            CancellationToken cancellationToken) =>
        {
            var command = new LoginUserCommand(request.Email, request.Password);
            var result = await mediator.Send(command, cancellationToken);

            return result.ToHttpResult(auth =>
            {
                authCookieWriter.ClearAll();

                if (auth.Status == LoginFlowStatus.RequiresEmailConfirmation)
                {
                    emailConfirmationCookieWriter.Append(
                        auth.EmailConfirmationToken!,
                        auth.ExpiresAt!.Value);

                    return Results.Ok(new AuthStateResponse(AuthStates.RequiresVerification));
                }

                twoFactorAuthCookieWriter.Append(
                    auth.TwoFactorToken!,
                    auth.ExpiresAt!.Value);

                return Results.Ok(new AuthStateResponse(AuthStates.RequiresTwoFactor));
            });
        });

        return group;
    }
}
