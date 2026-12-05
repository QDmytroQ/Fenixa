using MediatR;
using Shared.Messaging.IntegrationEvents;
using Study.Persistence;

namespace Study.Integration;

/*public sealed class CardsDeletedEventHandler : INotificationHandler<CardsDeletedIntegrationEvent>
{
    private readonly StudyDbContext _dbContext;

    public CardsDeletedEventHandler(StudyDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public Task Handle(CardsDeletedIntegrationEvent notification, CancellationToken cancellationToken)
    {
        throw new NotImplementedException();
    }
}*/
