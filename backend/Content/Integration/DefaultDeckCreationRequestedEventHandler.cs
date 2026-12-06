using Content.Domain.Constants;
using Content.Domain.Entities;
using Content.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Messaging.IntegrationEvents;

namespace Content.Integration;

public sealed class DefaultDeckCreationRequestedEventHandler :
    INotificationHandler<OnboardingCompletedIntegrationEvent>,
    INotificationHandler<LanguagePairCreatedIntegrationEvent>
{
    private readonly ContentDbContext _context;

    public DefaultDeckCreationRequestedEventHandler(ContentDbContext context)
    {
        _context = context;
    }

    public Task Handle(OnboardingCompletedIntegrationEvent notification, CancellationToken cancellationToken) =>
        EnsureMainDeckExistsAsync(notification.UserId, notification.ActiveLanguagePair, cancellationToken);

    public Task Handle(LanguagePairCreatedIntegrationEvent notification, CancellationToken cancellationToken) =>
        EnsureMainDeckExistsAsync(notification.UserId, notification.ActiveLanguagePair, cancellationToken);

    private async Task EnsureMainDeckExistsAsync(
        Guid userId,
        string activeLanguagePair,
        CancellationToken cancellationToken)
    {
        var deckExists = await _context.Decks.AnyAsync(
            d => d.UserId == userId && d.IsMain && d.ActiveLanguagePair == activeLanguagePair,
            cancellationToken);

        if (deckExists)
        {
            return;
        }

        var newDeck = new Deck
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Name = DeckConstants.MainDeckName,
            ActiveLanguagePair = activeLanguagePair,
            IsPublic = false,
            IsMain = true,
            Code = DeckCodeGenerator.Generate(DeckConstants.DeckCodeLength)
        };

        _context.Decks.Add(newDeck);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
