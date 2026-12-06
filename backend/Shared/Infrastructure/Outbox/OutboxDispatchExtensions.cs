using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Shared.Domain;

namespace Shared.Infrastructure.Outbox;

public static class OutboxDispatchExtensions
{
    public static async Task TryDispatchImmediatelyAsync(
        this IOutboxDbContext dbContext,
        OutboxMessage outboxMessage,
        INotification integrationEvent,
        IPublisher publisher,
        ILogger logger,
        CancellationToken cancellationToken)
    {
        try
        {
            await publisher.Publish(integrationEvent, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(
                ex,
                "Immediate dispatch failed for outbox message {MessageId} ({EventType}). Falling back to OutboxWorker.",
                outboxMessage.Id,
                outboxMessage.Type);

            try
            {
                var now = DateTime.UtcNow;
                var truncatedError = OutboxMessage.TruncateError(ex.Message);

                await dbContext.OutboxMessages
                    .Where(m => m.Id == outboxMessage.Id && m.ProcessedOnUtc == null)
                    .ExecuteUpdateAsync(
                        setters => setters
                            .SetProperty(m => m.NextRetryAtUtc, now)
                            .SetProperty(m => m.Error, truncatedError),
                        CancellationToken.None);
            }
            catch (Exception releaseEx)
            {
                logger.LogDebug(
                    releaseEx,
                    "Could not release lease early for outbox message {MessageId}; lease will expire automatically at {LeaseExpiresAtUtc}.",
                    outboxMessage.Id,
                    outboxMessage.NextRetryAtUtc);
            }

            return;
        }

        try
        {
            var processedAt = DateTime.UtcNow;

            await dbContext.OutboxMessages
                .Where(m => m.Id == outboxMessage.Id && m.ProcessedOnUtc == null)
                .ExecuteUpdateAsync(
                    setters => setters
                        .SetProperty(m => m.ProcessedOnUtc, processedAt)
                        .SetProperty(m => m.NextRetryAtUtc, (DateTime?)null)
                        .SetProperty(m => m.Error, (string?)null),
                    CancellationToken.None);
        }
        catch (Exception ex)
        {
            logger.LogWarning(
                ex,
                "Outbox message {MessageId} ({EventType}) was published immediately, but marking it as processed failed. OutboxWorker will retry after lease expiry.",
                outboxMessage.Id,
                outboxMessage.Type);
        }
    }
}
