using Content.Domain.Constants;
using Content.Domain.Entities;
using Content.Persistence;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Extensions;
using Shared.OperationResults;

namespace Content.Features.CloneDeck;

public sealed class CloneDeckCommandValidator : AbstractValidator<CloneDeckCommand>
{
    public CloneDeckCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.SourceDeckId).NotEmpty();

        When(x => !string.IsNullOrWhiteSpace(x.NewDeckName), () =>
        {
            RuleFor(x => x.NewDeckName!)
                .MaximumLength(DeckConstants.DeckNameMaxLength)
                .Matches(DeckConstants.DeckNamePattern)
                .WithMessage("Deck name contains invalid characters.")
                .Must(n => !string.Equals(n.CleanSpaces(), DeckConstants.MainDeckName, StringComparison.OrdinalIgnoreCase))
                .WithMessage($"Deck name '{DeckConstants.MainDeckName}' is reserved.");
        });
    }
}

public sealed class CloneDeckHandler : IRequestHandler<CloneDeckCommand, Result<ClonePublicDeckResponse>>
{
    private readonly ContentDbContext _context;

    public CloneDeckHandler(ContentDbContext context)
    {
        _context = context;
    }

    public async Task<Result<ClonePublicDeckResponse>> Handle(CloneDeckCommand request, CancellationToken cancellationToken)
    {
        var userDecksCount = await _context.Decks
            .CountAsync(d => d.UserId == request.UserId, cancellationToken);

        if (userDecksCount >= DeckConstants.MaxDecksForUser)
        {
            return Result<ClonePublicDeckResponse>.Failure(Error.Conflict($"You have reached the limit of {DeckConstants.MaxDecksForUser} decks"));
        }

        var sourceDeck = await _context.Decks.AsNoTracking()
            .Include(d => d.Cards)
                .ThenInclude(c => c.CardTags)
            .FirstOrDefaultAsync(d => d.Id == request.SourceDeckId, cancellationToken);

        if (sourceDeck == null)
        {
            return Result<ClonePublicDeckResponse>.Failure(Error.NotFound("Deck not found"));
        }

        if (sourceDeck.IsMain)
        {
            return Result<ClonePublicDeckResponse>.Failure(Error.Forbidden("Main deck cannot be cloned."));
        }

        if (!sourceDeck.IsPublic && sourceDeck.UserId != request.UserId)
        {
            return Result<ClonePublicDeckResponse>.Failure(Error.Forbidden("You do not have permission to clone this deck"));
        }

        var targetDeckName = (string.IsNullOrWhiteSpace(request.NewDeckName)
            ? $"{sourceDeck.Name} (Copy)"
            : request.NewDeckName).CleanSpaces();

        var isNameTaken = await _context.Decks.AnyAsync(
            d => d.UserId == request.UserId
                && d.ActiveLanguagePair == sourceDeck.ActiveLanguagePair
                && d.Name == targetDeckName,
            cancellationToken);

        if (isNameTaken)
        {
            return Result<ClonePublicDeckResponse>.Failure(Error.Conflict($"A deck with the name '{targetDeckName}' already exists. Please enter another name."));
        }

        var newDeckId = Guid.NewGuid();
        var clonedDeck = new Deck
        {
            Id = newDeckId,
            UserId = request.UserId,
            Name = targetDeckName,
            ActiveLanguagePair = sourceDeck.ActiveLanguagePair,
            IsPublic = false,
            IsMain = false,
            Code = string.Empty,
            Cards = new List<Card>()
        };

        foreach (var sourceCard in sourceDeck.Cards)
        {
            var newCardId = Guid.NewGuid();

            var clonedCard = new Card
            {
                Id = newCardId,
                DeckId = newDeckId,
                FrontText = sourceCard.FrontText,
                BackText = sourceCard.BackText,
                ContextExample = sourceCard.ContextExample,
                AudioUrl = sourceCard.AudioUrl,
                ImageUrl = sourceCard.ImageUrl,
                CardTags = sourceCard.CardTags.Select(ct => new CardTag
                {
                    CardId = newCardId,
                    TagId = ct.TagId
                }).ToList()
            };

            clonedDeck.Cards.Add(clonedCard);
        }

        _context.Decks.Add(clonedDeck);
        await _context.SaveChangesAsync(cancellationToken);

        return Result<ClonePublicDeckResponse>.Success(new ClonePublicDeckResponse(newDeckId));
    }
}
