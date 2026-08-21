using MediatR;
using Shared.IntegrationEvents;

namespace Study.Features.CardProgressRegistration;

public class CardsAddedEventHandler : INotificationHandler<CardsAddedEvent>
{
    private readonly ISender _sender;

    public CardsAddedEventHandler(ISender sender)
    {
        _sender = sender;
    }

    public async Task Handle(CardsAddedEvent notification, CancellationToken cancellationToken)
    {
        var cardInfos = notification.Cards
            .Select(c => new CardRegistrationInfo(c.CardId, c.ActiveLanguagePair))
            .ToList();

        var command = new RegisterCardsProgressCommand(notification.UserId, cardInfos);

        await _sender.Send(command, cancellationToken);
    }
}