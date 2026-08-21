using MediatR;

namespace Shared.IntegrationEvents;

public sealed record CardAddedInfo(Guid CardId, string ActiveLanguagePair);

public sealed record CardsAddedEvent(
    Guid UserId,
    IReadOnlyList<CardAddedInfo> Cards) : INotification;
