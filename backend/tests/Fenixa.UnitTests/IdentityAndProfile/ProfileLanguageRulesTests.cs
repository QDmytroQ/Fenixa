using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Profile.Domain.Entities;
using Profile.Features.CompleteOnboarding;
using Profile.Features.GetAppSettings;
using Profile.Features.GetUserSettings;
using Profile.Features.LanguagePairs;
using Profile.Features.UpdateSettings;
using Profile.Persistence;
using Shared.Abstractions;
using Shared.Messaging.IntegrationEvents;
using Shared.OperationResults;

namespace Fenixa.UnitTests.IdentityAndProfile;

public sealed class ProfileLanguageRulesTests
{
    private static ProfileDbContext CreateInMemoryContext()
    {
        var options = new DbContextOptionsBuilder<ProfileDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new ProfileDbContext(options);
    }

    [Theory]
    [InlineData("en", "en", "fr", "en")]
    [InlineData("uk", "fr", "uk", "uk")]
    [InlineData("en", "fr", "uk", "uk")]
    public async Task SetCurrentLanguagePairHandler_RecalculatesOrPreservesAppLanguage_AndPersists(
        string initialAppLanguage,
        string targetLearning,
        string targetTranslation,
        string expectedAppLanguage)
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var initialPair = new LanguagePair
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            LearningLanguage = "en",
            TranslationLanguage = "uk",
            CreatedAt = DateTimeOffset.UtcNow.AddMinutes(-5)
        };
        var targetPair = new LanguagePair
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            LearningLanguage = targetLearning,
            TranslationLanguage = targetTranslation,
            CreatedAt = DateTimeOffset.UtcNow
        };

        db.LanguagePairs.AddRange(initialPair, targetPair);
        db.AppSettings.Add(new AppSettings
        {
            UserId = userId,
            ActiveLanguagePair = "en_uk",
            AppLanguage = initialAppLanguage,
            IsOnboardingCompleted = true
        });
        await db.SaveChangesAsync();

        var handler = new SetCurrentLanguagePairHandler(db);
        var result = await handler.Handle(
            new SetCurrentLanguagePairCommand(userId, targetPair.Id),
            CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal($"{targetLearning}_{targetTranslation}", result.Value.ActiveLanguagePair);
        Assert.Equal(expectedAppLanguage, result.Value.AppLanguage);

        var persisted = await db.AppSettings.AsNoTracking().SingleAsync(s => s.UserId == userId);
        Assert.Equal($"{targetLearning}_{targetTranslation}", persisted.ActiveLanguagePair);
        Assert.Equal(expectedAppLanguage, persisted.AppLanguage);
    }

    [Theory]
    [InlineData("en", "en", "fr", "en", false)]
    [InlineData("uk", "fr", "uk", "uk", false)]
    [InlineData("en", "fr", "uk", "uk", false)]
    [InlineData("en", "en", "fr", "en", true)]
    [InlineData("uk", "fr", "uk", "uk", true)]
    [InlineData("en", "fr", "uk", "uk", true)]
    public async Task CreateLanguagePairHandler_NewAndExistingPairs_RecalculatesOrPreservesAppLanguage_AndPersists(
        string initialAppLanguage,
        string targetLearning,
        string targetTranslation,
        string expectedAppLanguage,
        bool pairAlreadyExists)
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();

        db.LanguagePairs.Add(new LanguagePair
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            LearningLanguage = "en",
            TranslationLanguage = "uk",
            CreatedAt = DateTimeOffset.UtcNow.AddMinutes(-5)
        });

        if (pairAlreadyExists)
        {
            db.LanguagePairs.Add(new LanguagePair
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                LearningLanguage = targetLearning,
                TranslationLanguage = targetTranslation,
                CreatedAt = DateTimeOffset.UtcNow.AddMinutes(-1)
            });
        }

        db.AppSettings.Add(new AppSettings
        {
            UserId = userId,
            ActiveLanguagePair = "en_uk",
            AppLanguage = initialAppLanguage,
            IsOnboardingCompleted = true
        });
        await db.SaveChangesAsync();

        var publisherMock = new Mock<IPublisher>();
        var handler = new CreateLanguagePairHandler(
            db,
            publisherMock.Object,
            NullLogger<CreateLanguagePairHandler>.Instance);

        var result = await handler.Handle(
            new CreateLanguagePairCommand(userId, targetLearning, targetTranslation),
            CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal($"{targetLearning}_{targetTranslation}", result.Value.ActiveLanguagePair);
        Assert.Equal(expectedAppLanguage, result.Value.AppLanguage);
        Assert.Equal(2, result.Value.Items.Count);

        var persisted = await db.AppSettings.AsNoTracking().SingleAsync(s => s.UserId == userId);
        Assert.Equal($"{targetLearning}_{targetTranslation}", persisted.ActiveLanguagePair);
        Assert.Equal(expectedAppLanguage, persisted.AppLanguage);

        var outboxMessages = await db.OutboxMessages.AsNoTracking().ToListAsync();
        if (pairAlreadyExists)
        {
            Assert.Empty(outboxMessages);
            publisherMock.Verify(p => p.Publish(It.IsAny<INotification>(), It.IsAny<CancellationToken>()), Times.Never);
        }
        else
        {
            var outbox = Assert.Single(outboxMessages);
            Assert.Equal("profile.language_pair_created.v1", outbox.Type);
            publisherMock.Verify(p => p.Publish(It.IsAny<INotification>(), It.IsAny<CancellationToken>()), Times.Once);
        }
    }

    [Fact]
    public async Task SetCurrentLanguagePairHandler_RejectsUnsupportedLegacyPair()
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var legacyPair = new LanguagePair
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            LearningLanguage = "de",
            TranslationLanguage = "uk",
            CreatedAt = DateTimeOffset.UtcNow
        };
        db.LanguagePairs.Add(legacyPair);
        db.AppSettings.Add(new AppSettings
        {
            UserId = userId,
            ActiveLanguagePair = "en_uk",
            AppLanguage = "uk",
            IsOnboardingCompleted = true
        });
        await db.SaveChangesAsync();

        var handler = new SetCurrentLanguagePairHandler(db);
        var result = await handler.Handle(
            new SetCurrentLanguagePairCommand(userId, legacyPair.Id),
            CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Equal(ErrorType.Validation, result.Error.Type);
    }

    [Fact]
    public async Task UpdateSettingsHandler_EnforcesAppLanguageMembershipAndRecalculatesOnPairSwitch()
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        db.LanguagePairs.AddRange(
            new LanguagePair
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                LearningLanguage = "en",
                TranslationLanguage = "uk",
                CreatedAt = DateTimeOffset.UtcNow.AddMinutes(-2)
            },
            new LanguagePair
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                LearningLanguage = "fr",
                TranslationLanguage = "uk",
                CreatedAt = DateTimeOffset.UtcNow.AddMinutes(-1)
            });
        db.AppSettings.Add(new AppSettings
        {
            UserId = userId,
            ActiveLanguagePair = "en_uk",
            AppLanguage = "uk",
            IsOnboardingCompleted = true
        });
        await db.SaveChangesAsync();

        var handler = new UpdateSettingsHandler(db);

        // 1. Updating AppLanguage within ActiveLanguagePair (en_uk: uk -> en) succeeds and persists
        var validLangUpdate = await handler.Handle(
            new UpdateSettingsCommand(userId, null, null, "en", null, null),
            CancellationToken.None);
        Assert.True(validLangUpdate.IsSuccess);
        Assert.Equal("en", (await db.AppSettings.AsNoTracking().SingleAsync(s => s.UserId == userId)).AppLanguage);

        // 2. Updating AppLanguage outside ActiveLanguagePair (en_uk: en -> fr) returns ErrorType.Validation
        var invalidLangUpdate = await handler.Handle(
            new UpdateSettingsCommand(userId, null, null, "fr", null, null),
            CancellationToken.None);
        Assert.True(invalidLangUpdate.IsFailure);
        Assert.Equal(ErrorType.Validation, invalidLangUpdate.Error.Type);
        Assert.Equal("en", (await db.AppSettings.AsNoTracking().SingleAsync(s => s.UserId == userId)).AppLanguage);

        // 3. Updating ActiveLanguagePair alone (en_uk with AppLanguage = en -> fr_uk) recalculates AppLanguage to "uk"
        var pairOnlyUpdate = await handler.Handle(
            new UpdateSettingsCommand(userId, null, null, null, "fr_uk", null),
            CancellationToken.None);
        Assert.True(pairOnlyUpdate.IsSuccess);

        var persistedAfterSwitch = await db.AppSettings.AsNoTracking().SingleAsync(s => s.UserId == userId);
        Assert.Equal("fr_uk", persistedAfterSwitch.ActiveLanguagePair);
        Assert.Equal("uk", persistedAfterSwitch.AppLanguage);
    }

    [Fact]
    public async Task CompleteOnboardingHandler_PersistsAppLanguageAndLanguagePair_AndCreatesOutboxMessage()
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var publisherMock = new Mock<IPublisher>();
        var handler = new CompleteOnboardingHandler(
            db,
            publisherMock.Object,
            NullLogger<CompleteOnboardingHandler>.Instance);

        var result = await handler.Handle(
            new CompleteOnboardingCommand(
                userId,
                "Europe/Kyiv",
                "dark",
                "uk",
                "en_uk",
                "08:30"),
            CancellationToken.None);

        Assert.True(result.IsSuccess);

        var persistedSettings = await db.AppSettings.AsNoTracking().SingleAsync(s => s.UserId == userId);
        Assert.True(persistedSettings.IsOnboardingCompleted);
        Assert.Equal("en_uk", persistedSettings.ActiveLanguagePair);
        Assert.Equal("uk", persistedSettings.AppLanguage);

        var persistedPair = await db.LanguagePairs.AsNoTracking().SingleAsync(p => p.UserId == userId);
        Assert.Equal("en", persistedPair.LearningLanguage);
        Assert.Equal("uk", persistedPair.TranslationLanguage);

        var outbox = await db.OutboxMessages.AsNoTracking().SingleAsync();
        Assert.Equal("profile.onboarding_completed.v1", outbox.Type);
        publisherMock.Verify(p => p.Publish(It.IsAny<INotification>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetSettingsHandlers_ReturnEffectiveAppLanguagePostOnboarding_AndEmptyStringPreOnboarding()
    {
        await using var db = CreateInMemoryContext();
        var preOnboardingUserId = Guid.NewGuid();
        var postOnboardingUserId = Guid.NewGuid();

        // Simulate legacy row where AppLanguage ("fr") does not match ActiveLanguagePair ("en_uk")
        db.AppSettings.Add(new AppSettings
        {
            UserId = postOnboardingUserId,
            ActiveLanguagePair = "en_uk",
            AppLanguage = "fr",
            IsOnboardingCompleted = true
        });
        await db.SaveChangesAsync();

        var userInfoReaderMock = new Mock<IUserInfoReader>();
        userInfoReaderMock
            .Setup(r => r.GetByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new UserInfo("tester", "tester@fenixa.test"));

        var appSettingsHandler = new GetAppSettingsHandler(db);
        var userSettingsHandler = new GetUserSettingsHandler(db, userInfoReaderMock.Object);
        var languagePairsHandler = new GetLanguagePairsHandler(db);

        // Pre-onboarding: null AppSettings -> AppLanguage = "" and IsOnboardingCompleted = false
        var preAppRes = await appSettingsHandler.Handle(new GetAppSettingsQuery(preOnboardingUserId), CancellationToken.None);
        Assert.Equal(string.Empty, preAppRes.Value.AppLanguage);
        Assert.False(preAppRes.Value.IsOnboardingCompleted);

        var preUserRes = await userSettingsHandler.Handle(new GetUserSettingsQuery(preOnboardingUserId), CancellationToken.None);
        Assert.Equal(string.Empty, preUserRes.Value.AppLanguage);
        Assert.False(preUserRes.Value.IsOnboardingCompleted);

        // Post-onboarding with mismatched legacy AppLanguage -> effective fallback to translationLanguage ("uk")
        var postAppRes = await appSettingsHandler.Handle(new GetAppSettingsQuery(postOnboardingUserId), CancellationToken.None);
        Assert.Equal("uk", postAppRes.Value.AppLanguage);

        var postUserRes = await userSettingsHandler.Handle(new GetUserSettingsQuery(postOnboardingUserId), CancellationToken.None);
        Assert.Equal("uk", postUserRes.Value.AppLanguage);

        var pairsRes = await languagePairsHandler.Handle(new GetLanguagePairsQuery(postOnboardingUserId), CancellationToken.None);
        Assert.Equal("uk", pairsRes.Value.AppLanguage);
    }
}
