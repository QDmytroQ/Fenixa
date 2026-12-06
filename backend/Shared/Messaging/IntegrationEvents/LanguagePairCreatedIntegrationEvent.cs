using MediatR;

namespace Shared.Messaging.IntegrationEvents;

public sealed record LanguagePairCreatedIntegrationEvent(
    Guid UserId,
    string ActiveLanguagePair) : INotification;
