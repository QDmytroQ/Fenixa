using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions; 
using Profile.Persistence;
using System;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace Profile.Infrastructure;

public sealed class ProcessOutboxMessagesJob : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<ProcessOutboxMessagesJob> _logger;

    public ProcessOutboxMessagesJob(
        IServiceProvider serviceProvider,
        ILogger<ProcessOutboxMessagesJob> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));

        while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                await ProcessMessagesAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Critical error occurred while processing outbox messages.");
            }
        }
    }

    private async Task ProcessMessagesAsync(CancellationToken cancellationToken)
    {
        using var scope = _serviceProvider.CreateScope();

        var baseOptions = scope.ServiceProvider.GetRequiredService<DbContextOptions<ProfileDbContext>>();

        var OptionsWithoutLoging = new DbContextOptionsBuilder<ProfileDbContext>(baseOptions)
            .UseLoggerFactory(NullLoggerFactory.Instance).Options;

        using var dbContext = new ProfileDbContext(OptionsWithoutLoging);

        var publisher = scope.ServiceProvider.GetRequiredService<IPublisher>();

        var messages = await dbContext.OutboxMessages
            .Where(m => m.ProcessedOnUtc == null)
            .OrderBy(m => m.OccurredOnUtc)
            .Take(20)
            .ToListAsync(cancellationToken);

        if (!messages.Any())
        {
            return;
        }

        foreach (var message in messages)
        {
            try
            {
                Type? eventType = Type.GetType(message.Type);

                if (eventType is null)
                {
                    _logger.LogWarning("Could not resolve type: {Type}", message.Type);
                    message.Error = "Type not found";
                    continue;
                }

                var domainEvent = JsonSerializer.Deserialize(message.Content, eventType) as INotification;

                if (domainEvent is null)
                {
                    _logger.LogWarning("Deserialized event is null for message: {Id}", message.Id);
                    message.Error = "Deserialization failed";
                    continue;
                }

                await publisher.Publish(domainEvent, cancellationToken);

                message.ProcessedOnUtc = DateTime.UtcNow;
                message.Error = null;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing outbox message {Id}", message.Id);
                message.Error = ex.Message;
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);
    }
}