using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Messaging.IntegrationEvents;
using Study.Domain.Enums;
using Study.Persistence;

namespace Study.Integration;

public sealed class CardChangedLearningDataHandler : INotificationHandler<CardChangedLearningData>
{
    private readonly StudyDbContext _dbContext;
    private readonly TimeProvider _timeProvider;

    public CardChangedLearningDataHandler(StudyDbContext dbContext, TimeProvider timeProvider)
    {
        _dbContext = dbContext;
        _timeProvider = timeProvider;
    }

    public async Task Handle(CardChangedLearningData notification, CancellationToken cancellationToken)
    {
        var now = _timeProvider.GetUtcNow();

        await _dbContext.CardProgress
            .Where(cp => cp.CardId == notification.cardId)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(cp => cp.Status, CardStatus.New)
                    .SetProperty(cp => cp.Step, (int?)null)
                    .SetProperty(cp => cp.NextReviewDate, now)
                    .SetProperty(cp => cp.LastReviewedAt, now)
                    .SetProperty(cp => cp.Stability, (double?)null)
                    .SetProperty(cp => cp.Difficulty, (double?)null),
                cancellationToken);
    }
}
