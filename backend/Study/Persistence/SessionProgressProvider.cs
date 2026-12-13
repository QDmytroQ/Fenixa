using Study.Domain.Entities;
using Study.Domain.Enums;
using Study.Domain.interfaces;
using Microsoft.EntityFrameworkCore;

namespace Study.Persistence
{
    public class SessionProgressProvider : ISessionProgressProvider
    {
        private readonly StudyDbContext _studyContext;
        private readonly TimeProvider _timeProvider;

        public SessionProgressProvider(StudyDbContext studyContext, TimeProvider timeProvider)
        {
            _studyContext = studyContext;
            _timeProvider = timeProvider;
        }

        public async Task<List<CardProgress>> GetProgressesForSessionAsync(
            Guid userId,
            string activeLanguagePair,
            int maxCards,
            CancellationToken cancellationToken)
        {
            var limit = Math.Clamp(maxCards, 1, 12);
            var now = _timeProvider.GetUtcNow();
            var dueQueryLimit = limit * 2;

            // 1. Due review/learning/relearning cards first
            var dueProgresses = await _studyContext.CardProgress
                .AsNoTracking()
                .Where(x => x.UserId == userId
                         && x.ActiveLanguagePair == activeLanguagePair
                         && x.Status != CardStatus.New
                         && x.NextReviewDate <= now)
                .OrderBy(x => x.NextReviewDate)
                .ThenBy(x => x.CardId)
                .ThenBy(x => x.Direction)
                .Take(dueQueryLimit)
                .ToListAsync(cancellationToken);

            var selected = dueProgresses
                .DistinctBy(x => x.CardId)
                .Take(limit)
                .ToList();

            var remainingLimit = limit - selected.Count;

            if (remainingLimit > 0)
            {
                var selectedCardIds = selected.Select(x => x.CardId).ToHashSet();

                // 2. Fill remaining slots with new cards, excluding already-selected CardIds
                var newProgresses = await _studyContext.CardProgress
                    .AsNoTracking()
                    .Where(x => x.UserId == userId
                             && x.ActiveLanguagePair == activeLanguagePair
                             && x.Status == CardStatus.New
                             && !selectedCardIds.Contains(x.CardId))
                    .OrderBy(x => x.CardId)
                    .ThenBy(x => x.Direction)
                    .Take(remainingLimit * 2)
                    .ToListAsync(cancellationToken);

                var selectedNew = newProgresses
                    .DistinctBy(x => x.CardId)
                    .Take(remainingLimit)
                    .ToList();

                selected.AddRange(selectedNew);
            }

            return selected;
        }
    }
}
