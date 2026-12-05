using MediatR;

namespace Shared.Messaging.IntegrationEvents
{
    public record EmailVerificationChallengeInitiatedIntegrationEvent(
        string Email,
        string Username,
        string Code,
        DateTimeOffset ExpiresAt) : INotification;
}
