using MediatR;

namespace Shared.Messaging.IntegrationEvents
{
    public sealed record CardChangedLearningData(Guid cardId) : INotification;
}
