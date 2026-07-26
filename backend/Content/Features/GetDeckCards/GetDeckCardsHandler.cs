using Content.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.OperationResults;

namespace Content.Features.GetDeckCards;

public sealed class GetDeckCardsHandler : IRequestHandler<GetDeckCardsQuery, Result<GetDeckCardsResponse>>
{
    private readonly ContentDbContext _context;
    public GetDeckCardsHandler(ContentDbContext context)
    {
        _context = context;
    }
    public async Task<Result<GetDeckCardsResponse>> Handle(GetDeckCardsQuery request, CancellationToken cancellationToken)
    {
        var deckData = await _context.Decks.AsNoTracking()
        .Where(d => d.Id == request.DeckId && d.UserId == request.UserId)
        .Select(d => new
        {
            d.Id,
            d.Name,
            Cards = d.Cards.Select(c => new CardDto(
                c.Id,
                c.FrontText,
                c.BackText,
                c.ContextExample,
                c.AudioUrl,
                c.CardTags.Select(ct => ct.Tag.Name).ToList()
            )).ToList()
        })
        .FirstOrDefaultAsync(cancellationToken);

        if (deckData == null)
        {
            return Result<GetDeckCardsResponse>.Failure(Error.NotFound("Deck not found or access denied."));
        }

        var response = new GetDeckCardsResponse(
            deckData.Id,
            deckData.Name,
            deckData.Cards
        );

        return Result<GetDeckCardsResponse>.Success(response);
    }
}
