using Content.Persistence;
using Microsoft.EntityFrameworkCore;
using Shared.Abstractions;

namespace Content.Integration;

public sealed class CardContentReader : ICardContentReader
{
    private readonly ContentDbContext _context;

    public CardContentReader(ContentDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<CardContentDetails>> GetByIdsAsync(
        IReadOnlyList<Guid> cardIds,
        CancellationToken cancellationToken)
    {
        if (cardIds.Count == 0)
        {
            return Array.Empty<CardContentDetails>();
        }

        return await _context.Cards
            .AsNoTracking()
            .Where(c => cardIds.Contains(c.Id))
            .Select(c => new CardContentDetails(
                c.Id,
                c.FrontText,
                c.BackText,
                c.ContextExample,
                c.AudioUrl,
                c.ImageUrl))
            .ToListAsync(cancellationToken);
    }
}
