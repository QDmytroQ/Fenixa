using Content.Persistence;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Domain.Constants;
using Shared.OperationResults;

namespace Content.Features.GetDeckCards;

public sealed class GetDeckCardsQueryValidator : AbstractValidator<GetDeckCardsQuery>
{
    public GetDeckCardsQueryValidator()
    {
        RuleFor(x => x.Page)
            .GreaterThanOrEqualTo(1);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(10, 50)
            .WithMessage("PageSize must be between 10 and 50.");

        When(x => x.DeckId is null, () =>
        {
            RuleFor(x => x.ActiveLanguagePair)
                .NotEmpty()
                .Matches(LanguagePairConstants.FormatPattern)
                .WithMessage("Active language pair must be in the format 'uk_en'.");
        });
    }
}

public sealed class GetDeckCardsHandler : IRequestHandler<GetDeckCardsQuery, Result<GetDeckCardsResponse>>
{
    private readonly ContentDbContext _context;

    public GetDeckCardsHandler(ContentDbContext context)
    {
        _context = context;
    }

    public async Task<Result<GetDeckCardsResponse>> Handle(GetDeckCardsQuery request, CancellationToken cancellationToken)
    {
        var deckQuery = _context.Decks
            .AsNoTracking()
            .Where(d => d.UserId == request.UserId);

        if (request.DeckId.HasValue)
        {
            deckQuery = deckQuery.Where(d => d.Id == request.DeckId.Value);
        }
        else
        {
            deckQuery = deckQuery.Where(d => d.IsMain && d.ActiveLanguagePair == request.ActiveLanguagePair);
        }

        var deck = await deckQuery
            .Select(d => new { d.Id, d.Name })
            .FirstOrDefaultAsync(cancellationToken);

        if (deck == null)
        {
            return Result<GetDeckCardsResponse>.Failure(Error.NotFound("Deck not found or access denied."));
        }

        var cards = await _context.Cards
            .AsNoTracking()
            .Where(c => c.DeckId == deck.Id)
            .OrderBy(c => c.FrontText)
            .ThenBy(c => c.Id)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(c => new CardDto(
                c.Id,
                c.FrontText,
                c.BackText,
                c.ContextExample,
                c.AudioUrl,
                c.ImageUrl,
                c.CardTags.Select(ct => ct.Tag.Name).ToList()
            ))
            .ToListAsync(cancellationToken);

        var totalCards = await _context.Cards.CountAsync(c => c.DeckId == deck.Id, cancellationToken);

        var response = new GetDeckCardsResponse(
            deck.Id,
            deck.Name,
            request.Page,
            request.PageSize,
            totalCards,
            cards
        );

        return Result<GetDeckCardsResponse>.Success(response);
    }
}
