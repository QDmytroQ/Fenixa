using MediatR;
using System;
using System.Collections.Generic;
using System.Text;

namespace Shared.Messaging.IntegrationEvents
{
    public record PasswordResetInitiatedIntegrationEvent(
        string Email,
        string Username,
        string Code,
        DateTimeOffset ExpiresAt) : INotification;
}
