using MediatR;

namespace Shared.Messaging.IntegrationEvents;

public sealed record CardAddedInfo(Guid CardId, string ActiveLanguagePair);

public sealed record CardsAddedIntegrationEvent(
    Guid UserId,
    IReadOnlyList<CardAddedInfo> Cards) : INotification;
