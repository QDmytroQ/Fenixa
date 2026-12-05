using MediatR;

namespace Shared.Messaging.IntegrationEvents
{
    public sealed record CardsDeletedIntegrationEvent(
        Guid UserId,
        IReadOnlyList<Guid> CardIds) : INotification;
}
