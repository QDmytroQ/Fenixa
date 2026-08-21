using MediatR;
using Shared.Abstractions;
using Shared.Extensions;

namespace Profile.Features.UpdateSettings;

public sealed record UpdateSettingsRequest(
    string? Timezone,
    string? Theme,
    string? AppLanguage,
    string? ActiveLanguagePair,
    string? DailyReminderTime);

public static class UpdateSettingsEndpoint
{
    public static RouteGroupBuilder MapUpdateSettingsEndpoint(this RouteGroupBuilder group)
    {
        group.MapPut("/settings", async (
            UpdateSettingsRequest request,
            IMediator mediator,
            ICurrentUserContext currentUser,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId == Guid.Empty)
            {
                return Results.Unauthorized();
            }

            var command = new UpdateSettingsCommand(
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
