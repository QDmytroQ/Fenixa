using MediatR;
using Profile.Persistence;
using Shared.Messaging.IntegrationEvents;

namespace Profile.Integration;

public sealed class UserRegisteredEventHandler : INotificationHandler<UserRegisteredIntegrationEvent>
{
    private readonly ProfileDbContext _dbContext;

    public UserRegisteredEventHandler(ProfileDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public Task Handle(UserRegisteredIntegrationEvent notification, CancellationToken cancellationToken)
    {
        return Task.CompletedTask;
    }
}
