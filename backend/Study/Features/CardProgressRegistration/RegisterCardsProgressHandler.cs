using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Shared.Extensions;
using Study.Domain.Entities;
using Study.Domain.Enums;
using Study.Persistence;

namespace Study.Features.CardProgressRegistration;

public class RegisterCardsProgressHandler : IRequestHandler<RegisterCardsProgressCommand>
{
    private readonly StudyDbContext _studyContext;
    private readonly ILogger<RegisterCardsProgressHandler> _logger;

    public RegisterCardsProgressHandler(
        StudyDbContext studyContext,
        ILogger<RegisterCardsProgressHandler> logger)
    {
        _studyContext = studyContext;
        _logger = logger;
    }

    public async Task Handle(RegisterCardsProgressCommand request, CancellationToken cancellationToken)
    {
        if (request.Cards is null || request.Cards.Count == 0)
        {
            return;
        }

        var distinctCards = request.Cards
            .DistinctBy(c => c.CardId)
            .ToList();

        var cardIds = distinctCards.Select(c => c.CardId).ToList();

        var existingPairs = (await _studyContext.CardProgress
                .AsNoTracking()
                .Where(cp => cp.UserId == request.UserId && cardIds.Contains(cp.CardId))
                .Select(cp => new { cp.CardId, cp.Direction })
                .ToListAsync(cancellationToken))
            .Select(x => (x.CardId, x.Direction))
            .ToHashSet();

        var now = DateTimeOffset.UtcNow;
        var progresses = BuildMissingProgresses(request.UserId, distinctCards, existingPairs, now);

        if (progresses.Count == 0)
        {
            return;
        }

        _studyContext.ChangeTracker.AutoDetectChangesEnabled = false;

        try
        {
            _studyContext.CardProgress.AddRange(progresses);
            await _studyContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueConstraintViolation())
        {
            _logger.LogInformation(
                "Concurrent duplicate CardProgress registration detected for UserId {UserId}; reconciling remaining entries.",
                request.UserId);

            foreach (var entry in _studyContext.ChangeTracker.Entries<CardProgress>()
                         .Where(e => e.State == EntityState.Added)
                         .ToList())
            {
                entry.State = EntityState.Detached;
            }

            var refreshedPairs = (await _studyContext.CardProgress
                    .AsNoTracking()
                    .Where(cp => cp.UserId == request.UserId && cardIds.Contains(cp.CardId))
                    .Select(cp => new { cp.CardId, cp.Direction })
                    .ToListAsync(cancellationToken))
                .Select(x => (x.CardId, x.Direction))
                .ToHashSet();

            var remaining = BuildMissingProgresses(request.UserId, distinctCards, refreshedPairs, now);
            if (remaining.Count > 0)
            {
                _studyContext.CardProgress.AddRange(remaining);
                await _studyContext.SaveChangesAsync(cancellationToken);
            }
        }
        finally
        {
            _studyContext.ChangeTracker.AutoDetectChangesEnabled = true;
        }
    }

    private static List<CardProgress> BuildMissingProgresses(
        Guid userId,
        IReadOnlyList<CardRegistrationInfo> cards,
        HashSet<(Guid CardId, CardDirection Direction)> existingPairs,
        DateTimeOffset now)
    {
        var progresses = new List<CardProgress>(cards.Count * 2);

        foreach (var card in cards)
        {
            if (!existingPairs.Contains((card.CardId, CardDirection.FrontToBack)))
            {
                progresses.Add(CreateProgress(userId, card, CardDirection.FrontToBack, now));
            }

            if (!existingPairs.Contains((card.CardId, CardDirection.BackToFront)))
            {
                progresses.Add(CreateProgress(userId, card, CardDirection.BackToFront, now));
            }
        }

        return progresses;
    }

    private static CardProgress CreateProgress(
        Guid userId,
        CardRegistrationInfo card,
        CardDirection direction,
        DateTimeOffset now)
    {
        return new CardProgress
        {
            UserId = userId,
            CardId = card.CardId,
            ActiveLanguagePair = card.ActiveLanguagePair,
            Direction = direction,

            Status = CardStatus.New,
            Step = null,
            NextReviewDate = now,
            LastReviewedAt = now,
            Stability = null,
            Difficulty = null,
        };
    }
}
