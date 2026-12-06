using System.Text.Json;
using MediatR;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Shared.Domain;

namespace Shared.Infrastructure.Outbox;

public sealed class OutboxWorker<TDbContext> : BackgroundService
    where TDbContext : DbContext, IOutboxDbContext
{
    private const int BatchSize = 20;
    private const int MaxRetries = 5;
    private const int BaseRetryDelaySeconds = 5;
    private static readonly TimeSpan PollingInterval = TimeSpan.FromSeconds(5);
    private static readonly TimeSpan LeaseDuration = TimeSpan.FromSeconds(60);

    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<OutboxWorker<TDbContext>> _logger;

    public OutboxWorker(
        IServiceProvider serviceProvider,
        ILogger<OutboxWorker<TDbContext>> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(PollingInterval);

        while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                await ProcessMessagesAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Critical error in OutboxWorker for {ContextType}.", typeof(TDbContext).Name);
            }
        }
    }

    private async Task ProcessMessagesAsync(CancellationToken cancellationToken)
    {
        List<OutboxMessage> claimedMessages;

        using (var claimScope = _serviceProvider.CreateScope())
        {
            var claimDbContext = claimScope.ServiceProvider.GetRequiredService<TDbContext>();
            claimedMessages = await ClaimBatchAsync(claimDbContext, cancellationToken);
        }

        if (claimedMessages.Count == 0)
        {
            return;
        }

        foreach (var message in claimedMessages.OrderBy(m => m.OccurredOnUtc))
        {
            if (cancellationToken.IsCancellationRequested)
            {
                break;
            }

            await ProcessSingleMessageAsync(message, cancellationToken);
        }
    }

    private static async Task<List<OutboxMessage>> ClaimBatchAsync(
        TDbContext dbContext,
        CancellationToken cancellationToken)
    {
        var entityType = dbContext.Model.FindEntityType(typeof(OutboxMessage))
            ?? throw new InvalidOperationException(
                $"{nameof(OutboxMessage)} is not configured in {typeof(TDbContext).Name}.");

        var tableName = entityType.GetTableName()
            ?? throw new InvalidOperationException(
                $"Table name for {nameof(OutboxMessage)} could not be resolved in {typeof(TDbContext).Name}.");

        var schema = entityType.GetSchema();
        var qualifiedTable = string.IsNullOrWhiteSpace(schema)
            ? $"[{EscapeIdentifier(tableName)}]"
            : $"[{EscapeIdentifier(schema)}].[{EscapeIdentifier(tableName)}]";

        var now = DateTime.UtcNow;
        var leaseUntil = now.Add(LeaseDuration);

        var sql = $"""
            ;WITH cte AS (
                SELECT TOP (@batchSize) *
                FROM {qualifiedTable} WITH (UPDLOCK, READPAST, ROWLOCK)
                WHERE [ProcessedOnUtc] IS NULL
                  AND [FailedOnUtc] IS NULL
                  AND ([NextRetryAtUtc] IS NULL OR [NextRetryAtUtc] <= @now)
                ORDER BY [OccurredOnUtc]
            )
            UPDATE cte
            SET [NextRetryAtUtc] = @leaseUntil
            OUTPUT INSERTED.*;
            """;

        return await dbContext.OutboxMessages
            .FromSqlRaw(
                sql,
                new SqlParameter("@batchSize", BatchSize),
                new SqlParameter("@now", now),
                new SqlParameter("@leaseUntil", leaseUntil))
            .AsNoTracking()
            .ToListAsync(cancellationToken);
    }

    private async Task ProcessSingleMessageAsync(OutboxMessage message, CancellationToken cancellationToken)
    {
        using var scope = _serviceProvider.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<TDbContext>();
        var publisher = scope.ServiceProvider.GetRequiredService<IPublisher>();

        var eventType = IntegrationEventRegistry.ResolveType(message.Type);
        if (eventType is null)
        {
            var reason = $"Unresolvable integration event type '{message.Type}'.";
            _logger.LogError(
                "Outbox message {MessageId} moved to dead-letter: {Reason}",
                message.Id,
                reason);

            await MarkAsFailedAsync(dbContext, message.Id, message.RetryCount, reason);
            return;
        }

        INotification? domainEvent;
        try
        {
            domainEvent = JsonSerializer.Deserialize(message.Content, eventType) as INotification;
        }
        catch (JsonException ex)
        {
            _logger.LogError(
                ex,
                "Outbox message {MessageId} ({EventType}) failed JSON deserialization and moved to dead-letter.",
                message.Id,
                message.Type);

            await MarkAsFailedAsync(dbContext, message.Id, message.RetryCount, $"Deserialization failed: {ex.Message}");
            return;
        }

        if (domainEvent is null)
        {
            const string reason = "Deserialized payload is null or does not implement INotification.";
            _logger.LogError(
                "Outbox message {MessageId} ({EventType}) moved to dead-letter: {Reason}",
                message.Id,
                message.Type,
                reason);

            await MarkAsFailedAsync(dbContext, message.Id, message.RetryCount, reason);
            return;
        }

        try
        {
            await publisher.Publish(domainEvent, cancellationToken);
            await MarkAsProcessedAsync(dbContext, message.Id);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            var nextRetryCount = message.RetryCount + 1;

            if (nextRetryCount >= MaxRetries)
            {
                _logger.LogError(
                    ex,
                    "Outbox message {MessageId} ({EventType}) failed after {MaxRetries} attempts and moved to dead-letter.",
                    message.Id,
                    message.Type,
                    MaxRetries);

                await MarkAsFailedAsync(dbContext, message.Id, nextRetryCount, ex.ToString());
                return;
            }

            var delay = TimeSpan.FromSeconds(BaseRetryDelaySeconds * Math.Pow(2, nextRetryCount));
            var nextRetryAtUtc = DateTime.UtcNow.Add(delay);

            _logger.LogWarning(
                ex,
                "Failed to process outbox message {MessageId} ({EventType}) on attempt {Attempt}/{MaxRetries}. Next retry at {NextRetryAtUtc}.",
                message.Id,
                message.Type,
                nextRetryCount,
                MaxRetries,
                nextRetryAtUtc);

            await ScheduleRetryAsync(dbContext, message.Id, nextRetryCount, nextRetryAtUtc, ex.Message);
        }
    }

    private static Task MarkAsProcessedAsync(TDbContext dbContext, Guid messageId)
    {
        var processedAt = DateTime.UtcNow;

        return dbContext.OutboxMessages
            .Where(m => m.Id == messageId)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(m => m.ProcessedOnUtc, processedAt)
                    .SetProperty(m => m.NextRetryAtUtc, (DateTime?)null)
                    .SetProperty(m => m.Error, (string?)null),
                CancellationToken.None);
    }

    private static Task ScheduleRetryAsync(
        TDbContext dbContext,
        Guid messageId,
        int retryCount,
        DateTime nextRetryAtUtc,
        string error)
    {
        var truncatedError = OutboxMessage.TruncateError(error);

        return dbContext.OutboxMessages
            .Where(m => m.Id == messageId && m.ProcessedOnUtc == null)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(m => m.RetryCount, retryCount)
                    .SetProperty(m => m.NextRetryAtUtc, nextRetryAtUtc)
                    .SetProperty(m => m.Error, truncatedError),
                CancellationToken.None);
    }

    private static Task MarkAsFailedAsync(
        TDbContext dbContext,
        Guid messageId,
        int retryCount,
        string error)
    {
        var failedAt = DateTime.UtcNow;
        var truncatedError = OutboxMessage.TruncateError(error);

        return dbContext.OutboxMessages
            .Where(m => m.Id == messageId && m.ProcessedOnUtc == null)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(m => m.RetryCount, retryCount)
                    .SetProperty(m => m.FailedOnUtc, failedAt)
                    .SetProperty(m => m.NextRetryAtUtc, (DateTime?)null)
                    .SetProperty(m => m.Error, truncatedError),
                CancellationToken.None);
    }

    private static string EscapeIdentifier(string identifier) => identifier.Replace("]", "]]");
}
