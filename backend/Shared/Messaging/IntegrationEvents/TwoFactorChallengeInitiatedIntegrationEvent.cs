using MediatR;

namespace Shared.Messaging.IntegrationEvents
{
    public record TwoFactorChallengeInitiatedIntegrationEvent(
        string Email,
        string Username,
        string Code,
        DateTimeOffset ExpiresAt) : INotification;
}
