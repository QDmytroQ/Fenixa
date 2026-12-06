using System.Text.Json;
using MediatR;
using Shared.Infrastructure.Outbox;

namespace Shared.Domain;

public sealed class OutboxMessage
{
    public const int MaxTypeLength = 255;
    public const int MaxErrorLength = 1500;
    public static readonly TimeSpan DefaultImmediateDispatchLease = TimeSpan.FromSeconds(30);

    public Guid Id { get; set; }

    public string Type { get; set; } = string.Empty;

    public string Content { get; set; } = string.Empty;

    public DateTime OccurredOnUtc { get; set; }

    public DateTime? ProcessedOnUtc { get; set; }

    public int RetryCount { get; set; }

    public DateTime? NextRetryAtUtc { get; set; }

    public DateTime? FailedOnUtc { get; set; }

    public string? Error { get; set; }

    public static OutboxMessage Create(INotification integrationEvent, TimeSpan? immediateLease = null)
    {
        ArgumentNullException.ThrowIfNull(integrationEvent);

        var eventType = integrationEvent.GetType();
        var now = DateTime.UtcNow;
        var lease = immediateLease ?? DefaultImmediateDispatchLease;

        return new OutboxMessage
        {
            Id = Guid.NewGuid(),
            Type = IntegrationEventRegistry.GetEventName(eventType),
            Content = JsonSerializer.Serialize(integrationEvent, eventType),
            OccurredOnUtc = now,
            RetryCount = 0,
            NextRetryAtUtc = lease > TimeSpan.Zero ? now.Add(lease) : null
        };
    }

    public static string? TruncateError(string? error)
    {
        if (string.IsNullOrEmpty(error))
        {
            return error;
        }

        return error.Length <= MaxErrorLength
            ? error
            : error[..MaxErrorLength];
    }
}
