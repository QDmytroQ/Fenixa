using MediatR;
using Shared.Abstractions;
using Shared.Extensions;

namespace Profile.Features.CompleteOnboarding;

public sealed record CompleteOnboardingRequest(
    string ActiveLanguagePair,
    string AppLanguage,
    string Theme,
    string Timezone,
    string DailyReminderTime);

public static class CompleteOnboardingEndpoint
{
    public static RouteGroupBuilder MapCompleteOnboardingEndpoint(this RouteGroupBuilder group)
    {
        group.MapPost("/onboarding/complete", async (
            CompleteOnboardingRequest request,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var command = new CompleteOnboardingCommand(
                currentUser.UserId,
                request.Timezone,
                request.Theme,
                request.AppLanguage,
                request.ActiveLanguagePair,
                request.DailyReminderTime);

            var result = await mediator.Send(command, cancellationToken);
            return result.ToHttpResult(Results.NoContent);
        })
        .RequireAuthorization();

        return group;
    }
}
