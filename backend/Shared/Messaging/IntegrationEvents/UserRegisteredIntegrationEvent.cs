using MediatR;

namespace Shared.Messaging.IntegrationEvents
{
    public record UserRegisteredIntegrationEvent(
        string Email,
        string Username,
        string Code,
        DateTimeOffset ExpiresAt) : INotification;

}