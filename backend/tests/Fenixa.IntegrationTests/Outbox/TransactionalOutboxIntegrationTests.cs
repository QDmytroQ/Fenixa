using System.Collections.Concurrent;
using Content.Integration;
using Content.Persistence;
using Fenixa.IntegrationTests.Infrastructure;
using MediatR;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Shared.Domain;
using Shared.Infrastructure.Outbox;
using Shared.Messaging.IntegrationEvents;
using Study.Features.CardProgressRegistration;
using Study.Persistence;

namespace Fenixa.IntegrationTests.Outbox;

[Collection(IntegrationCollection.CollectionName)]
public sealed class TransactionalOutboxIntegrationTests : IAsyncLifetime
{
    private readonly FenixaIntegrationFixture _fixture;
    private string _isolatedOutboxConnectionString = string.Empty;

    public TransactionalOutboxIntegrationTests(FenixaIntegrationFixture fixture)
    {
        _fixture = fixture;
    }

    public async Task InitializeAsync()
    {
        var dbName = $"FenixaOutboxTest_{Guid.NewGuid():N}";

        var masterBuilder = new SqlConnectionStringBuilder(_fixture.SqlConnectionString)
        {
            InitialCatalog = "master"
        };

        await using (var conn = new SqlConnection(masterBuilder.ConnectionString))
        {
            await conn.OpenAsync();
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = $"CREATE DATABASE [{dbName}];";
            await cmd.ExecuteNonQueryAsync();
        }

        var isolatedBuilder = new SqlConnectionStringBuilder(_fixture.SqlConnectionString)
        {
            InitialCatalog = dbName
        };
        _isolatedOutboxConnectionString = isolatedBuilder.ConnectionString;

        await using var context = CreateIsolatedContentContext();
        await context.Database.MigrateAsync();
    }

    public async Task DisposeAsync()
    {
        if (string.IsNullOrWhiteSpace(_isolatedOutboxConnectionString))
        {
            return;
        }

        var dbName = new SqlConnectionStringBuilder(_isolatedOutboxConnectionString).InitialCatalog;
        var masterBuilder = new SqlConnectionStringBuilder(_fixture.SqlConnectionString)
        {
            InitialCatalog = "master"
        };

        try
        {
            await using var conn = new SqlConnection(masterBuilder.ConnectionString);
            await conn.OpenAsync();
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = $"ALTER DATABASE [{dbName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [{dbName}];";
            await cmd.ExecuteNonQueryAsync();
        }
        catch
        {
            // Ignore container teardown races
        }
    }

    [Fact]
    public async Task TryDispatchImmediatelyAsync_MarksProcessedOnSuccess_AndReleasesLeaseOnFailure()
    {
        var evt = new CardsAddedIntegrationEvent(
            Guid.NewGuid(),
            [new CardAddedInfo(Guid.NewGuid(), "en_uk")]);

        // 1. Happy path -> ProcessedOnUtc populated, NextRetryAtUtc cleared
        await using (var db = CreateIsolatedContentContext())
        {
            var msg = OutboxMessage.Create(evt);
            db.OutboxMessages.Add(msg);
            await db.SaveChangesAsync();

            var okPublisher = new Mock<IPublisher>();
            await db.TryDispatchImmediatelyAsync(
                msg,
                evt,
                okPublisher.Object,
                NullLogger.Instance,
                CancellationToken.None);

            var persisted = await db.OutboxMessages.AsNoTracking().SingleAsync(m => m.Id == msg.Id);
            Assert.NotNull(persisted.ProcessedOnUtc);
            Assert.Null(persisted.NextRetryAtUtc);
            Assert.Null(persisted.Error);
        }

        // 2. Failure path -> ProcessedOnUtc stays null, lease released to <= now, Error recorded
        await using (var db = CreateIsolatedContentContext())
        {
            var msg = OutboxMessage.Create(evt, TimeSpan.FromMinutes(5));
            db.OutboxMessages.Add(msg);
            await db.SaveChangesAsync();

            var failingPublisher = new Mock<IPublisher>();
            failingPublisher
                .Setup(p => p.Publish(It.IsAny<INotification>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new InvalidOperationException("Downstream temporary outage"));

            await db.TryDispatchImmediatelyAsync(
                msg,
                evt,
                failingPublisher.Object,
                NullLogger.Instance,
                CancellationToken.None);

            var persisted = await db.OutboxMessages.AsNoTracking().SingleAsync(m => m.Id == msg.Id);
            Assert.Null(persisted.ProcessedOnUtc);
            Assert.NotNull(persisted.NextRetryAtUtc);
            Assert.True(persisted.NextRetryAtUtc <= DateTime.UtcNow.AddSeconds(2));
            Assert.Contains("Downstream temporary outage", persisted.Error);
        }
    }

    [Fact]
    public async Task OutboxWorker_ConcurrentReplicasWithRowLocking_ProcessesEachMessageExactlyOnce()
    {
        const int totalMessages = 25;
        var expectedCardIds = new HashSet<Guid>();

        await using (var seedContext = CreateIsolatedContentContext())
        {
            await seedContext.OutboxMessages.ExecuteDeleteAsync();

            for (var i = 0; i < totalMessages; i++)
            {
                var cardId = Guid.NewGuid();
                expectedCardIds.Add(cardId);

                var evt = new CardsAddedIntegrationEvent(
                    Guid.NewGuid(),
                    [new CardAddedInfo(cardId, "en_uk")]);

                seedContext.OutboxMessages.Add(OutboxMessage.Create(evt, TimeSpan.Zero));
            }

            await seedContext.SaveChangesAsync();
        }

        var publishedCardIds = new ConcurrentBag<Guid>();
        var publisherMock = new Mock<IPublisher>();
        publisherMock
            .Setup(p => p.Publish(It.IsAny<INotification>(), It.IsAny<CancellationToken>()))
            .Returns<INotification, CancellationToken>(async (notification, ct) =>
            {
                await Task.Delay(15, ct);
                if (notification is CardsAddedIntegrationEvent added)
                {
                    publishedCardIds.Add(added.Cards[0].CardId);
                }
            });

        using var provider1 = BuildWorkerServiceProvider(publisherMock.Object);
        using var provider2 = BuildWorkerServiceProvider(publisherMock.Object);

        using var worker1 = new OutboxWorker<ContentDbContext>(
            provider1,
            NullLogger<OutboxWorker<ContentDbContext>>.Instance);
        using var worker2 = new OutboxWorker<ContentDbContext>(
            provider2,
            NullLogger<OutboxWorker<ContentDbContext>>.Instance);

        using var cts = new CancellationTokenSource();
        await worker1.StartAsync(cts.Token);
        await worker2.StartAsync(cts.Token);

        var deadline = DateTime.UtcNow.AddSeconds(15);
        while (publishedCardIds.Count < totalMessages && DateTime.UtcNow < deadline)
        {
            await Task.Delay(200);
        }

        await cts.CancelAsync();
        await worker1.StopAsync(CancellationToken.None);
        await worker2.StopAsync(CancellationToken.None);

        Assert.Equal(totalMessages, publishedCardIds.Count);
        Assert.Equal(expectedCardIds, publishedCardIds.ToHashSet());

        await using var verifyContext = CreateIsolatedContentContext();
        var unprocessedCount = await verifyContext.OutboxMessages.CountAsync(m => m.ProcessedOnUtc == null);
        Assert.Equal(0, unprocessedCount);
    }

    [Fact]
    public async Task OutboxWorker_HandlesPoisonPills_SchedulesBackoff_AndMovesExhaustedMessagesToDeadLetter()
    {
        var unknownTypeId = Guid.NewGuid();
        var corruptJsonId = Guid.NewGuid();
        var firstFailureUserId = Guid.NewGuid();
        var exhaustedFailureUserId = Guid.NewGuid();
        var healthyUserId = Guid.NewGuid();

        OutboxMessage firstFailureMsg;
        OutboxMessage exhaustedMsg;
        OutboxMessage healthyMsg;

        await using (var seed = CreateIsolatedContentContext())
        {
            await seed.OutboxMessages.ExecuteDeleteAsync();

            seed.OutboxMessages.Add(new OutboxMessage
            {
                Id = unknownTypeId,
                Type = "nonexistent.event.v999",
                Content = "{}",
                OccurredOnUtc = DateTime.UtcNow.AddSeconds(-10)
            });

            seed.OutboxMessages.Add(new OutboxMessage
            {
                Id = corruptJsonId,
                Type = "content.cards_added.v1",
                Content = "{broken-json",
                OccurredOnUtc = DateTime.UtcNow.AddSeconds(-9)
            });

            firstFailureMsg = OutboxMessage.Create(
                new CardsAddedIntegrationEvent(firstFailureUserId, [new CardAddedInfo(Guid.NewGuid(), "en_uk")]),
                TimeSpan.Zero);
            seed.OutboxMessages.Add(firstFailureMsg);

            exhaustedMsg = OutboxMessage.Create(
                new CardsAddedIntegrationEvent(exhaustedFailureUserId, [new CardAddedInfo(Guid.NewGuid(), "en_uk")]),
                TimeSpan.Zero);
            exhaustedMsg.RetryCount = 4; // Next failure is 5th -> Dead-Letter
            seed.OutboxMessages.Add(exhaustedMsg);

            healthyMsg = OutboxMessage.Create(
                new CardsAddedIntegrationEvent(healthyUserId, [new CardAddedInfo(Guid.NewGuid(), "en_uk")]),
                TimeSpan.Zero);
            seed.OutboxMessages.Add(healthyMsg);

            await seed.SaveChangesAsync();
        }

        var oversizedExceptionMessage = new string('E', OutboxMessage.MaxErrorLength + 400);
        var publisherMock = new Mock<IPublisher>();
        publisherMock
            .Setup(p => p.Publish(It.IsAny<INotification>(), It.IsAny<CancellationToken>()))
            .Returns<INotification, CancellationToken>((notification, _) =>
            {
                if (notification is CardsAddedIntegrationEvent evt &&
                    (evt.UserId == firstFailureUserId || evt.UserId == exhaustedFailureUserId))
                {
                    throw new InvalidOperationException(oversizedExceptionMessage);
                }

                return Task.CompletedTask;
            });

        using var provider = BuildWorkerServiceProvider(publisherMock.Object);
        using var worker = new OutboxWorker<ContentDbContext>(
            provider,
            NullLogger<OutboxWorker<ContentDbContext>>.Instance);

        using var cts = new CancellationTokenSource();
        await worker.StartAsync(cts.Token);

        var deadline = DateTime.UtcNow.AddSeconds(12);
        while (DateTime.UtcNow < deadline)
        {
            await using var pollDb = CreateIsolatedContentContext();
            var healthyDone = await pollDb.OutboxMessages
                .AnyAsync(m => m.Id == healthyMsg.Id && m.ProcessedOnUtc != null);
            if (healthyDone)
            {
                break;
            }

            await Task.Delay(200);
        }

        await cts.CancelAsync();
        await worker.StopAsync(CancellationToken.None);

        await using var assertDb = CreateIsolatedContentContext();
        var rows = await assertDb.OutboxMessages.AsNoTracking().ToDictionaryAsync(m => m.Id);

        // 1 & 2: Unresolvable type and corrupt JSON went straight to Dead-Letter
        Assert.NotNull(rows[unknownTypeId].FailedOnUtc);
        Assert.Null(rows[unknownTypeId].ProcessedOnUtc);

        Assert.NotNull(rows[corruptJsonId].FailedOnUtc);
        Assert.Null(rows[corruptJsonId].ProcessedOnUtc);

        // 3: First transient failure scheduled backoff and truncated >1500 char error cleanly
        var retried = rows[firstFailureMsg.Id];
        Assert.Equal(1, retried.RetryCount);
        Assert.Null(retried.FailedOnUtc);
        Assert.Null(retried.ProcessedOnUtc);
        Assert.NotNull(retried.NextRetryAtUtc);
        Assert.True(retried.NextRetryAtUtc > DateTime.UtcNow);
        Assert.Equal(OutboxMessage.MaxErrorLength, retried.Error!.Length);

        // 4: 5th failure moved to Dead-Letter
        var exhausted = rows[exhaustedMsg.Id];
        Assert.Equal(5, exhausted.RetryCount);
        Assert.NotNull(exhausted.FailedOnUtc);
        Assert.Null(exhausted.NextRetryAtUtc);
        Assert.Equal(OutboxMessage.MaxErrorLength, exhausted.Error!.Length);

        // 5: Healthy message behind poison pills still succeeded
        Assert.NotNull(rows[healthyMsg.Id].ProcessedOnUtc);
        Assert.Null(rows[healthyMsg.Id].FailedOnUtc);
    }

    [Fact]
    public async Task Consumers_AreIdempotentOnDuplicateDelivery()
    {
        var userId = Guid.NewGuid();
        var cardId = Guid.NewGuid();

        using var scope1 = _fixture.Services.CreateScope();
        var mediator1 = scope1.ServiceProvider.GetRequiredService<IMediator>();

        var registerCmd = new RegisterCardsProgressCommand(
            userId,
            [new CardRegistrationInfo(cardId, "en_uk")]);

        // Execute twice -> must not throw unique constraint violation or duplicate rows
        await mediator1.Send(registerCmd);
        await mediator1.Send(registerCmd);

        var studyDb = scope1.ServiceProvider.GetRequiredService<StudyDbContext>();
        var progressRows = await studyDb.CardProgress
            .AsNoTracking()
            .Where(cp => cp.UserId == userId && cp.CardId == cardId)
            .ToListAsync();
        Assert.Equal(2, progressRows.Count); // FrontToBack + BackToFront only

        // Onboarding default deck creation handler executed twice -> only 1 main deck
        var deckHandler = new DefaultDeckCreationRequestedEventHandler(
            scope1.ServiceProvider.GetRequiredService<ContentDbContext>());
        var onboardingEvt = new OnboardingCompletedIntegrationEvent(userId, "en_uk");

        await deckHandler.Handle(onboardingEvt, CancellationToken.None);
        await deckHandler.Handle(onboardingEvt, CancellationToken.None);

        var contentDb = scope1.ServiceProvider.GetRequiredService<ContentDbContext>();
        var mainDecksCount = await contentDb.Decks
            .CountAsync(d => d.UserId == userId && d.IsMain);
        Assert.Equal(1, mainDecksCount);
    }

    private ContentDbContext CreateIsolatedContentContext()
    {
        var options = new DbContextOptionsBuilder<ContentDbContext>()
            .UseSqlServer(
                _isolatedOutboxConnectionString,
                sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", "content"))
            .Options;

        return new ContentDbContext(options);
    }

    private ServiceProvider BuildWorkerServiceProvider(IPublisher publisher)
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddDbContext<ContentDbContext>(options =>
            options.UseSqlServer(
                _isolatedOutboxConnectionString,
                sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", "content")));
        services.AddSingleton(publisher);

        return services.BuildServiceProvider();
    }
}
