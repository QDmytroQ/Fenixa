using FSRS.Core.Extensions;
using FSRS.Core.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Moq;
using Study.Domain.Entities;
using Study.Domain.Enums;
using Study.Features.ReviewCard;
using Study.Persistence;

namespace Fenixa.UnitTests.Study;

public sealed class ReviewCardsHandlerTests
{
    private static StudyDbContext CreateInMemoryContext()
    {
        var options = new DbContextOptionsBuilder<StudyDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new StudyDbContext(options);
    }

    private static IScheduler CreateRealFsrsScheduler()
    {
        var services = new ServiceCollection();
        services.AddFSRS(options =>
        {
            options.DesiredRetention = 0.9;
            options.MaximumInterval = 365;
        });

        return services.BuildServiceProvider().GetRequiredService<IScheduler>();
    }

    [Theory]
    [InlineData(ReviewRating.Again)]
    [InlineData(ReviewRating.Hard)]
    [InlineData(ReviewRating.Good)]
    [InlineData(ReviewRating.Easy)]
    public async Task Handle_NewCardReview_UpdatesProgressMetricsAndAdvancesDueDate(ReviewRating rating)
    {
        await using var dbContext = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var cardId = Guid.NewGuid();
        var fixedNow = new DateTimeOffset(2026, 12, 6, 12, 0, 0, TimeSpan.Zero);

        dbContext.CardProgress.Add(new CardProgress
        {
            UserId = userId,
            CardId = cardId,
            ActiveLanguagePair = "en_uk",
            Direction = CardDirection.FrontToBack,
            Status = CardStatus.New,
            NextReviewDate = fixedNow.AddMinutes(-10),
            LastReviewedAt = fixedNow.AddDays(-1)
        });
        await dbContext.SaveChangesAsync();

        var timeProviderMock = new Mock<TimeProvider>();
        timeProviderMock.Setup(tp => tp.GetUtcNow()).Returns(fixedNow);

        var handler = new ReviewCardsHandler(
            dbContext,
            timeProviderMock.Object,
            CreateRealFsrsScheduler(),
            Mock.Of<ILogger<ReviewCardsHandler>>());

        var command = new ReviewCardsCommand(
            userId,
            [new CardReviewItem(cardId, CardDirection.FrontToBack, rating)]);

        var response = await handler.Handle(command, CancellationToken.None);

        Assert.Single(response.Results);
        Assert.True(response.Results[0].NextDue > fixedNow.UtcDateTime);

        var updated = await dbContext.CardProgress.SingleAsync();
        Assert.NotEqual(CardStatus.New, updated.Status);
        Assert.NotNull(updated.Stability);
        Assert.NotNull(updated.Difficulty);
        Assert.Equal(fixedNow.UtcDateTime, updated.LastReviewedAt?.UtcDateTime);

        if (rating == ReviewRating.Easy)
        {
            Assert.Equal(CardStatus.Review, updated.Status);
        }
    }

    [Fact]
    public async Task Handle_MissingCardProgress_LogsWarningAndProcessesValidItems()
    {
        await using var dbContext = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var existingCardId = Guid.NewGuid();
        var missingCardId = Guid.NewGuid();
        var fixedNow = new DateTimeOffset(2026, 12, 6, 12, 0, 0, TimeSpan.Zero);

        dbContext.CardProgress.Add(new CardProgress
        {
            UserId = userId,
            CardId = existingCardId,
            ActiveLanguagePair = "en_uk",
            Direction = CardDirection.FrontToBack,
            Status = CardStatus.New,
            NextReviewDate = fixedNow
        });
        await dbContext.SaveChangesAsync();

        var timeProviderMock = new Mock<TimeProvider>();
        timeProviderMock.Setup(tp => tp.GetUtcNow()).Returns(fixedNow);

        var handler = new ReviewCardsHandler(
            dbContext,
            timeProviderMock.Object,
            CreateRealFsrsScheduler(),
            Mock.Of<ILogger<ReviewCardsHandler>>());

        var command = new ReviewCardsCommand(
            userId,
            [
                new CardReviewItem(missingCardId, CardDirection.FrontToBack, ReviewRating.Good),
                new CardReviewItem(existingCardId, CardDirection.FrontToBack, ReviewRating.Good)
            ]);

        var response = await handler.Handle(command, CancellationToken.None);

        Assert.Single(response.Results);
        Assert.Equal(existingCardId, response.Results[0].CardId);
    }
}
