using MediatR;
using Shared.OperationResults;

namespace Profile.Features.CompleteOnboarding;

public sealed record CompleteOnboardingCommand(
    Guid UserId,
    string Timezone,
    string Theme,
    string AppLanguage,
    string ActiveLanguagePair,
    string DailyReminderTime) : IRequest<Result>;
