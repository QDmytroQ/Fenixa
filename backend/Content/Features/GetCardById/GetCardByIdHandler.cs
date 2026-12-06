using Content.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.OperationResults;

namespace Content.Features.GetCardById;

public sealed class GetCardByIdHandler : IRequestHandler<GetCardByIdQuery, Result<GetCardByIdResponse>>
{
    private readonly ContentDbContext _context;

    public GetCardByIdHandler(ContentDbContext context)
    {
        _context = context;
    }

    public async Task<Result<GetCardByIdResponse>> Handle(GetCardByIdQuery request, CancellationToken cancellationToken)
    {
        var card = await _context.Cards
            .AsNoTracking()
            .Where(c => c.Id == request.CardId)
            .Select(c => new
            {
                c.Id,
                c.DeckId,
                DeckUserId = c.Deck.UserId,
                c.FrontText,
                c.BackText,
                c.ContextExample,
                c.AudioUrl,
                c.ImageUrl,
                Tags = c.CardTags.Select(ct => ct.Tag.Name).ToList()
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (card is null)
        {
            return Result<GetCardByIdResponse>.Failure(Error.NotFound("Card was not found."));
        }

        if (card.DeckUserId != request.UserId)
        {
            return Result<GetCardByIdResponse>.Failure(Error.Forbidden("You do not have permission to access this card."));
        }

        return Result<GetCardByIdResponse>.Success(new GetCardByIdResponse(
            card.Id,
            card.DeckId,
            card.FrontText,
            card.BackText,
            card.ContextExample,
            card.AudioUrl,
            card.ImageUrl,
            card.Tags));
    }
}
