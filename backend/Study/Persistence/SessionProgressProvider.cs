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
            var now = _timeProvider.GetUtcNow();
            var dueQueryLimit = maxCards * 2;

            // 1. Беремо картки, які час повторювати
            var dueProgresses = await _studyContext.CardProgress
                .Where(x => x.UserId == userId
                         && x.ActiveLanguagePair == activeLanguagePair
                         && x.Status != CardStatus.New
                         && x.NextReviewDate <= now)
                .OrderBy(x => x.NextReviewDate)
                .Take(dueQueryLimit)
                .ToListAsync(cancellationToken);

            var selected = dueProgresses
                .DistinctBy(x => x.CardId)
                .Take(maxCards)
                .ToList();

            var remainingLimit = maxCards - selected.Count;

            if (remainingLimit > 0)
            {
                var newProgresses = await _studyContext.CardProgress
                    .Where(x => x.UserId == userId
                             && x.ActiveLanguagePair == activeLanguagePair
                             && x.Status == CardStatus.New)
                    .OrderBy(x => x.CardId)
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
