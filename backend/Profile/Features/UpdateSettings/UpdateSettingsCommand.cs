using MediatR;
using Shared.OperationResults;

namespace Profile.Features.UpdateSettings;

public sealed record UpdateSettingsCommand(
    Guid UserId,
    string? Timezone,
    string? Theme,
    string? AppLanguage,
    string? ActiveLanguagePair,
    string? DailyReminderTime) : IRequest<Result>;
