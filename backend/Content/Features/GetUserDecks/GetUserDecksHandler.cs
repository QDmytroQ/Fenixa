using Content.Persistence;
using Shared.OperationResults;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Content.Features.GetUserDecks;

public sealed class GetUserDecksHandler : IRequestHandler<GetUserDecksQuery, Result<GetUserDecksResponse>>
{
    private readonly ContentDbContext _context;
    public GetUserDecksHandler(ContentDbContext context)
    {
        _context = context;
    }
    public async Task<Result<GetUserDecksResponse>> Handle(GetUserDecksQuery request, CancellationToken cancellationToken)
    {

        IReadOnlyList<DeckSummaryDto> decks = await _context.Decks.AsNoTracking()
            .Where(d => d.UserId == request.UserId)
            .Select(d => new DeckSummaryDto(
                d.Id,
                d.Name,
                d.TargetLanguage,
                d.IsPublic,
                d.Cards.Count()
            ))
            .ToListAsync(cancellationToken);


        return Result<GetUserDecksResponse>.Success(new GetUserDecksResponse(decks));
    }
}
