using MediatR;
using System;
using System.Collections.Generic;
using System.Text;

namespace Shared.Messaging.IntegrationEvents
{
    public sealed record OnboardingCompletedIntegrationEvent(
    Guid UserId,
    string ActiveLanguagePair) : INotification;
}
