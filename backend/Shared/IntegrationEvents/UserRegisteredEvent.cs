using MediatR;

namespace Shared.IntegrationEvents;

public sealed record UserRegisteredEvent(
    Guid UserId,
    string Email) : INotification;
