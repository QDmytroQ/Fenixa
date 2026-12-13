using Microsoft.EntityFrameworkCore;
using Moq;
using Study.Domain.Entities;
using Study.Domain.Enums;
using Study.Persistence;

namespace Fenixa.UnitTests.Study;

public sealed class SessionProgressProviderTests
{
    private static StudyDbContext CreateInMemoryContext()
    {
        var options = new DbContextOptionsBuilder<StudyDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new StudyDbContext(options);
    }

    [Fact]
    public async Task GetProgressesForSessionAsync_ReturnsDueCardsBeforeNewCards_AndCapsAtTwelve()
    {
        await using var dbContext = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var fixedNow = new DateTimeOffset(2026, 12, 7, 12, 0, 0, TimeSpan.Zero);

        var dueCard1 = Guid.NewGuid();
        var dueCard2 = Guid.NewGuid();
        var futureCard = Guid.NewGuid();

        dbContext.CardProgress.AddRange(
            new CardProgress
            {
                UserId = userId,
                CardId = dueCard2,
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.FrontToBack,
                Status = CardStatus.Review,
                NextReviewDate = fixedNow.AddMinutes(-5),
                Stability = 4.5
            },
            new CardProgress
            {
                UserId = userId,
                CardId = dueCard1,
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.BackToFront,
                Status = CardStatus.Learning,
                NextReviewDate = fixedNow.AddMinutes(-30),
                Stability = 1.2
            },
            new CardProgress
            {
                UserId = userId,
                CardId = futureCard,
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.FrontToBack,
                Status = CardStatus.Review,
                NextReviewDate = fixedNow.AddHours(2),
                Stability = 8.0
            });

        for (var i = 0; i < 15; i++)
        {
            dbContext.CardProgress.Add(new CardProgress
            {
                UserId = userId,
                CardId = Guid.NewGuid(),
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.FrontToBack,
                Status = CardStatus.New,
                NextReviewDate = fixedNow
            });
        }

        await dbContext.SaveChangesAsync();

        var timeProviderMock = new Mock<TimeProvider>();
        timeProviderMock.Setup(tp => tp.GetUtcNow()).Returns(fixedNow);

        var provider = new SessionProgressProvider(dbContext, timeProviderMock.Object);

        var result = await provider.GetProgressesForSessionAsync(userId, "en_uk", 20, CancellationToken.None);

        Assert.Equal(12, result.Count);
        Assert.Equal(dueCard1, result[0].CardId);
        Assert.Equal(dueCard2, result[1].CardId);
        Assert.DoesNotContain(result, x => x.CardId == futureCard);
        Assert.Equal(10, result.Count(x => x.Status == CardStatus.New));
        Assert.Equal(12, result.Select(x => x.CardId).Distinct().Count());
    }

    [Fact]
    public async Task GetProgressesForSessionAsync_DeduplicatesCardIdsAcrossDueAndNewDirections()
    {
        await using var dbContext = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var fixedNow = new DateTimeOffset(2026, 12, 7, 12, 0, 0, TimeSpan.Zero);

        var sharedCardId = Guid.NewGuid();
        var pureNewCardId = Guid.NewGuid();

        dbContext.CardProgress.AddRange(
            // Shared card has one due direction and one new direction
            new CardProgress
            {
                UserId = userId,
                CardId = sharedCardId,
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.FrontToBack,
                Status = CardStatus.Review,
                NextReviewDate = fixedNow.AddMinutes(-10),
                Stability = 3.0
            },
            new CardProgress
            {
                UserId = userId,
                CardId = sharedCardId,
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.BackToFront,
                Status = CardStatus.New,
                NextReviewDate = fixedNow
            },
            // Pure new card has two directions
            new CardProgress
            {
                UserId = userId,
                CardId = pureNewCardId,
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.FrontToBack,
                Status = CardStatus.New,
                NextReviewDate = fixedNow
            },
            new CardProgress
            {
                UserId = userId,
                CardId = pureNewCardId,
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.BackToFront,
                Status = CardStatus.New,
                NextReviewDate = fixedNow
            });

        await dbContext.SaveChangesAsync();

        var timeProviderMock = new Mock<TimeProvider>();
        timeProviderMock.Setup(tp => tp.GetUtcNow()).Returns(fixedNow);

        var provider = new SessionProgressProvider(dbContext, timeProviderMock.Object);

        var result = await provider.GetProgressesForSessionAsync(userId, "en_uk", 12, CancellationToken.None);

        Assert.Equal(2, result.Count);
        Assert.Equal(sharedCardId, result[0].CardId);
        Assert.Equal(CardDirection.FrontToBack, result[0].Direction);
        Assert.Equal(pureNewCardId, result[1].CardId);
        Assert.Equal(CardDirection.FrontToBack, result[1].Direction);
    }

    [Fact]
    public async Task GetProgressesForSessionAsync_FiltersByUserAndLanguagePair()
    {
        await using var dbContext = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var otherUserId = Guid.NewGuid();
        var fixedNow = new DateTimeOffset(2026, 12, 7, 12, 0, 0, TimeSpan.Zero);

        dbContext.CardProgress.AddRange(
            new CardProgress
            {
                UserId = otherUserId,
                CardId = Guid.NewGuid(),
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.FrontToBack,
                Status = CardStatus.New,
                NextReviewDate = fixedNow
            },
            new CardProgress
            {
                UserId = userId,
                CardId = Guid.NewGuid(),
                ActiveLanguagePair = "de_uk",
                Direction = CardDirection.FrontToBack,
                Status = CardStatus.New,
                NextReviewDate = fixedNow
            });

        await dbContext.SaveChangesAsync();

        var timeProviderMock = new Mock<TimeProvider>();
        timeProviderMock.Setup(tp => tp.GetUtcNow()).Returns(fixedNow);

        var provider = new SessionProgressProvider(dbContext, timeProviderMock.Object);

        var result = await provider.GetProgressesForSessionAsync(userId, "en_uk", 12, CancellationToken.None);

        Assert.Empty(result);
    }
}
