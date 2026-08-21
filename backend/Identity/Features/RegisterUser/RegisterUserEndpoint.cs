using Identity.Infrastructure;
using MediatR;
using Identity.Domain;
using Shared.Extensions;

namespace Identity.Features.RegisterUser;

public sealed record RegisterUserRequest(string Username, string Email, string Password);

public static class RegisterUserEndpoint
{
    public static RouteGroupBuilder MapRegisterUserEndpoint(this RouteGroupBuilder group)
    {
        group.MapPost("/users", async (
            RegisterUserRequest request,
            IMediator mediator,
            IEmailVerificationCookieWriter emailVerificationCookieWriter,
            IAuthCookieWriter authCookieWriter,
            CancellationToken cancellationToken) =>
        {
            var command = new RegisterUserCommand(request.Username, request.Email, request.Password);
            var result = await mediator.Send(command, cancellationToken);

            return result.ToHttpResult(auth =>
            {
                authCookieWriter.ClearAll();
                emailVerificationCookieWriter.Append(auth.Token, auth.ExpiresAt);
                return Results.Ok(new AuthStateResponse(AuthStates.RequiresVerification));
            });
        });

        return group;
    }
}
