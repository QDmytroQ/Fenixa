using MediatR;
using Shared.OperationResults;

namespace Profile.Features.GetUserSettings;

public sealed record GetUserSettingsQuery(Guid UserId) : IRequest<Result<GetUserSettingsResponse>>;

public sealed record GetUserSettingsResponse(
    Guid UserId,
    string? Username,
    string? Email,
    string Timezone,
    string Theme,
    string AppLanguage,
    string ActiveLanguagePair,
    string DailyReminderTime,
    bool IsOnboardingCompleted);
