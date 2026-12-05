using Content.Domain.Constants;
using Content.Domain.Entities;
using Content.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Messaging.IntegrationEvents;

namespace Content.Integration;

public sealed class DefaultDeckCreationRequestedEventHandler : INotificationHandler<OnboardingCompletedIntegrationEvent>
{
    private readonly ContentDbContext _context;

    public DefaultDeckCreationRequestedEventHandler(ContentDbContext context)
    {
        _context = context;
    }

    public async Task Handle(OnboardingCompletedIntegrationEvent notification, CancellationToken cancellationToken)
    {
        const string normalizedName = "!DefaultDeck";

        var deckExists = await _context.Decks.AnyAsync(
            d => d.UserId == notification.UserId && d.IsMain,
            cancellationToken);

        if (deckExists)
        {
            return;
        }

        var newDeck = new Deck
        {
            Id = Guid.NewGuid(),
            UserId = notification.UserId,
            Name = normalizedName,
            ActiveLanguagePair = notification.ActiveLanguagePair,
            IsPublic = false,
            IsMain = true,
            Code = DeckCodeGenerator.Generate(DeckConstants.DeckCodeLength)
        };

        _context.Decks.Add(newDeck);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
