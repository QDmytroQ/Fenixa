using MediatR;
using Microsoft.EntityFrameworkCore;
using Shared.Messaging.IntegrationEvents;
using Study.Persistence;

namespace Study.Integration;

public sealed class CardsDeletedEventHandler : INotificationHandler<CardsDeletedIntegrationEvent>
{
    private readonly StudyDbContext _dbContext;

    public CardsDeletedEventHandler(StudyDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task Handle(CardsDeletedIntegrationEvent notification, CancellationToken cancellationToken)
    {
        if (notification.CardIds is null || notification.CardIds.Count == 0)
        {
            return;
        }

        await _dbContext.CardProgress
            .Where(cp => cp.UserId == notification.UserId && notification.CardIds.Contains(cp.CardId))
            .ExecuteDeleteAsync(cancellationToken);
    }
}
