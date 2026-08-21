using MediatR;

namespace Shared.IntegrationEvents;

public sealed record DefaultDeckCreationRequestedEvent(
    Guid UserId,
    string ActiveLanguagePair) : INotification;
