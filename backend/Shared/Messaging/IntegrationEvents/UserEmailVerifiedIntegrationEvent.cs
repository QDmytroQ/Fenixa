using MediatR;

namespace Shared.Messaging.IntegrationEvents
{
    public record UserEmailVerifiedIntegrationEvent(
    string Email,
    string Username) : INotification;
}
