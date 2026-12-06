using Content.Domain.Constants;
using Content.Domain.Entities;
using Content.Features.AddCard;
using Content.Features.CloneDeck;
using Content.Features.CreateDeck;
using Content.Features.DeleteCard;
using Content.Features.GetCardById;
using Content.Features.GetDeckCards;
using Content.Features.UpdateCard;
using Content.Features.UpdateDeck;
using Content.Infrastructure;
using Content.Integration;
using Content.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Shared.Messaging.IntegrationEvents;
using Shared.OperationResults;

namespace Fenixa.UnitTests.Content;

public sealed class DeckAndCardBusinessRulesTests
{
    private static ContentDbContext CreateInMemoryContext()
    {
        var options = new DbContextOptionsBuilder<ContentDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new ContentDbContext(options);
    }

    [Fact]
    public async Task AddCardHandler_CreatesOutboxEventOnlyForMainDeck()
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var mainDeck = new Deck { Id = Guid.NewGuid(), UserId = userId, Name = "!DefaultDeck", ActiveLanguagePair = "en_uk", IsMain = true };
        var quizDeck = new Deck { Id = Guid.NewGuid(), UserId = userId, Name = "QuizDeck", ActiveLanguagePair = "en_uk", IsMain = false };
        db.Decks.AddRange(mainDeck, quizDeck);
        await db.SaveChangesAsync();

        var tagServiceMock = new Mock<ITagService>();
        tagServiceMock
            .Setup(s => s.PrepareTagsAsync(It.IsAny<IReadOnlyList<string>?>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(Result.Success<IReadOnlyList<Tag>>(Array.Empty<Tag>()));

        var publisherMock = new Mock<IPublisher>();
        var handler = new AddCardHandler(db, tagServiceMock.Object, publisherMock.Object, NullLogger<AddCardHandler>.Instance);

        var quizResult = await handler.Handle(
            new AddCardCommand(userId, quizDeck.Id, "quiz word", "квіз слово", "", null, "https://cdn.test/quiz.png"),
            CancellationToken.None);

        Assert.True(quizResult.IsSuccess);
        var savedQuizCard = await db.Cards.SingleAsync(c => c.Id == quizResult.Value.CardId);
        Assert.Equal("https://cdn.test/quiz.png", savedQuizCard.ImageUrl);
        Assert.Empty(await db.OutboxMessages.ToListAsync());
        publisherMock.Verify(p => p.Publish(It.IsAny<INotification>(), It.IsAny<CancellationToken>()), Times.Never);

        var mainResult = await handler.Handle(
            new AddCardCommand(userId, mainDeck.Id, "main word", "основне слово", "", null),
            CancellationToken.None);

        Assert.True(mainResult.IsSuccess);
        var outbox = await db.OutboxMessages.SingleAsync();
        Assert.Equal("content.cards_added.v1", outbox.Type);
        publisherMock.Verify(p => p.Publish(It.IsAny<INotification>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CloneDeckHandler_RejectsMainDeck_AndAllowsQuizDeckWithoutOutbox()
    {
        await using var db = CreateInMemoryContext();
        var ownerId = Guid.NewGuid();
        var mainDeck = new Deck { Id = Guid.NewGuid(), UserId = ownerId, Name = "!DefaultDeck", ActiveLanguagePair = "en_uk", IsMain = true, IsPublic = true };
        var quizDeck = new Deck
        {
            Id = Guid.NewGuid(),
            UserId = ownerId,
            Name = "Travel",
            ActiveLanguagePair = "en_uk",
            IsMain = false,
            IsPublic = true,
            Cards = [new Card { Id = Guid.NewGuid(), FrontText = "ticket", BackText = "квиток", ImageUrl = "https://cdn.test/ticket.png" }]
        };
        db.Decks.AddRange(mainDeck, quizDeck);
        await db.SaveChangesAsync();

        var handler = new CloneDeckHandler(db);

        var cloneMainResult = await handler.Handle(new CloneDeckCommand(ownerId, mainDeck.Id, "Copy"), CancellationToken.None);
        Assert.True(cloneMainResult.IsFailure);
        Assert.Equal(ErrorType.Forbidden, cloneMainResult.Error.Type);

        var cloneQuizResult = await handler.Handle(new CloneDeckCommand(Guid.NewGuid(), quizDeck.Id, "My Travel"), CancellationToken.None);
        Assert.True(cloneQuizResult.IsSuccess);
        var clonedCard = await db.Cards.AsNoTracking().SingleAsync(c => c.DeckId == cloneQuizResult.Value.NewDeckId);
        Assert.Equal("https://cdn.test/ticket.png", clonedCard.ImageUrl);
        Assert.Empty(await db.OutboxMessages.ToListAsync());
    }

    [Fact]
    public async Task CreateDeckHandler_ScopesUniquenessByLanguagePair()
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var handler = new CreateDeckHandler(db);

        var first = await handler.Handle(new CreateDeckCommand(userId, "Travel", "en_uk", false), CancellationToken.None);
        var sameNameDifferentPair = await handler.Handle(new CreateDeckCommand(userId, "Travel", "de_uk", false), CancellationToken.None);
        var duplicateSamePair = await handler.Handle(new CreateDeckCommand(userId, "Travel", "en_uk", false), CancellationToken.None);

        Assert.True(first.IsSuccess);
        Assert.True(sameNameDifferentPair.IsSuccess);
        Assert.True(duplicateSamePair.IsFailure);
        Assert.Equal(ErrorType.Conflict, duplicateSamePair.Error.Type);
    }

    [Fact]
    public async Task UpdateDeckHandler_ForbidsModifyingMainDeck_ReservesDefaultDeckName_AndAllowsIsPublicOnlyUpdate()
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var mainDeck = new Deck { Id = Guid.NewGuid(), UserId = userId, Name = "!DefaultDeck", ActiveLanguagePair = "en_uk", IsMain = true };
        var quizDeck = new Deck { Id = Guid.NewGuid(), UserId = userId, Name = "Quiz", ActiveLanguagePair = "en_uk", IsMain = false, IsPublic = false };
        db.Decks.AddRange(mainDeck, quizDeck);
        await db.SaveChangesAsync();

        var handler = new UpdateDeckHandler(db);

        var updateMainResult = await handler.Handle(new UpdateDeckCommand(userId, mainDeck.Id, "Renamed", true), CancellationToken.None);
        Assert.True(updateMainResult.IsFailure);
        Assert.Equal(ErrorType.Forbidden, updateMainResult.Error.Type);

        var reserveNameResult = await handler.Handle(new UpdateDeckCommand(userId, quizDeck.Id, "!DefaultDeck", null), CancellationToken.None);
        Assert.True(reserveNameResult.IsFailure);
        Assert.Equal(ErrorType.Validation, reserveNameResult.Error.Type);

        var visibilityOnlyResult = await handler.Handle(new UpdateDeckCommand(userId, quizDeck.Id, null, true), CancellationToken.None);
        Assert.True(visibilityOnlyResult.IsSuccess);
        Assert.Equal("Quiz", quizDeck.Name);
        Assert.True(quizDeck.IsPublic);
    }

    [Fact]
    public async Task UpdateCardHandler_EmitsCardChangedLearningDataOnlyWhenResetProgressAndMainDeck()
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var mainDeck = new Deck { Id = Guid.NewGuid(), UserId = userId, Name = "!DefaultDeck", ActiveLanguagePair = "en_uk", IsMain = true };
        var quizDeck = new Deck { Id = Guid.NewGuid(), UserId = userId, Name = "Quiz", ActiveLanguagePair = "en_uk", IsMain = false };
        var mainCard = new Card { Id = Guid.NewGuid(), DeckId = mainDeck.Id, Deck = mainDeck, FrontText = "apple", BackText = "яблуко" };
        var quizCard = new Card { Id = Guid.NewGuid(), DeckId = quizDeck.Id, Deck = quizDeck, FrontText = "pear", BackText = "груша" };
        db.Decks.AddRange(mainDeck, quizDeck);
        db.Cards.AddRange(mainCard, quizCard);
        await db.SaveChangesAsync();

        var tagServiceMock = new Mock<ITagService>();
        var publisherMock = new Mock<IPublisher>();
        var handler = new UpdateCardHandler(db, tagServiceMock.Object, publisherMock.Object, NullLogger<UpdateCardHandler>.Instance);

        // 1. Quiz deck with ResetProgress = true -> no Outbox event
        var quizRes = await handler.Handle(
            new UpdateCardCommand(userId, quizDeck.Id, quizCard.Id, "pear", "груша", "ex", null, null, ResetProgress: true),
            CancellationToken.None);
        Assert.True(quizRes.IsSuccess);
        Assert.Empty(await db.OutboxMessages.ToListAsync());

        // 2. Main deck with ResetProgress = false -> updates text without Outbox event
        var mainNoResetRes = await handler.Handle(
            new UpdateCardCommand(userId, mainDeck.Id, mainCard.Id, "green apple", null, null, null, null, ResetProgress: false),
            CancellationToken.None);
        Assert.True(mainNoResetRes.IsSuccess);
        Assert.Equal("green apple", mainCard.FrontText);
        Assert.Empty(await db.OutboxMessages.ToListAsync());

        // 3. Main deck with ResetProgress = true (even without text changes) -> emits Outbox event
        var mainResetRes = await handler.Handle(
            new UpdateCardCommand(userId, mainDeck.Id, mainCard.Id, null, null, null, null, null, ResetProgress: true),
            CancellationToken.None);
        Assert.True(mainResetRes.IsSuccess);
        var outbox = await db.OutboxMessages.SingleAsync();
        Assert.Equal("content.card_learning_data_changed.v1", outbox.Type);
        publisherMock.Verify(p => p.Publish(It.IsAny<INotification>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetCardByIdHandler_EnforcesOwnershipAndReturnsCard()
    {
        await using var db = CreateInMemoryContext();
        var ownerId = Guid.NewGuid();
        var otherUserId = Guid.NewGuid();
        var deck = new Deck { Id = Guid.NewGuid(), UserId = ownerId, Name = "Quiz", ActiveLanguagePair = "en_uk" };
        var card = new Card
        {
            Id = Guid.NewGuid(),
            DeckId = deck.Id,
            Deck = deck,
            FrontText = "ocean",
            BackText = "океан",
            ImageUrl = "https://cdn.test/ocean.png"
        };
        db.Decks.Add(deck);
        db.Cards.Add(card);
        await db.SaveChangesAsync();

        var handler = new GetCardByIdHandler(db);

        var ok = await handler.Handle(new GetCardByIdQuery(ownerId, card.Id), CancellationToken.None);
        Assert.True(ok.IsSuccess);
        Assert.Equal("https://cdn.test/ocean.png", ok.Value.ImageUrl);

        var forbidden = await handler.Handle(new GetCardByIdQuery(otherUserId, card.Id), CancellationToken.None);
        Assert.True(forbidden.IsFailure);
        Assert.Equal(ErrorType.Forbidden, forbidden.Error.Type);

        var notFound = await handler.Handle(new GetCardByIdQuery(ownerId, Guid.NewGuid()), CancellationToken.None);
        Assert.True(notFound.IsFailure);
        Assert.Equal(ErrorType.NotFound, notFound.Error.Type);
    }

    [Fact]
    public async Task DeleteCardHandler_ReturnsNotFoundWhenCardMissing()
    {
        await using var db = CreateInMemoryContext();
        var handler = new DeleteCardHandler(db, Mock.Of<IPublisher>(), NullLogger<DeleteCardHandler>.Instance);

        var result = await handler.Handle(
            new DeleteCardCommand(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid()),
            CancellationToken.None);

        Assert.True(result.IsFailure);
        Assert.Equal(ErrorType.NotFound, result.Error.Type);
    }

    [Fact]
    public async Task GetDeckCardsHandler_ResolvesDefaultDeckByLanguagePairAndReturnsTotalCardsCount()
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var enMain = new Deck { Id = Guid.NewGuid(), UserId = userId, Name = DeckConstants.MainDeckName, ActiveLanguagePair = "en_uk", IsMain = true };
        var deMain = new Deck { Id = Guid.NewGuid(), UserId = userId, Name = DeckConstants.MainDeckName, ActiveLanguagePair = "de_uk", IsMain = true };
        db.Decks.AddRange(enMain, deMain);
        db.Cards.AddRange(
            new Card { Id = Guid.NewGuid(), DeckId = enMain.Id, FrontText = "beta", BackText = "бета", ImageUrl = "https://cdn.test/b.png" },
            new Card { Id = Guid.NewGuid(), DeckId = enMain.Id, FrontText = "alpha", BackText = "альфа" },
            new Card { Id = Guid.NewGuid(), DeckId = deMain.Id, FrontText = "haus", BackText = "дім" });
        await db.SaveChangesAsync();

        var handler = new GetDeckCardsHandler(db);
        var result = await handler.Handle(new GetDeckCardsQuery(userId, null, 1, 10, "en_uk"), CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal(enMain.Id, result.Value.DeckId);
        Assert.Equal(2, result.Value.CardsCount);
        Assert.Equal(["alpha", "beta"], result.Value.Cards.Select(c => c.FrontText).ToArray());
        Assert.Equal("https://cdn.test/b.png", result.Value.Cards[1].ImageUrl);
    }

    [Fact]
    public async Task DefaultDeckCreationRequestedEventHandler_CreatesOneMainDeckPerLanguagePair()
    {
        await using var db = CreateInMemoryContext();
        var userId = Guid.NewGuid();
        var handler = new DefaultDeckCreationRequestedEventHandler(db);

        await handler.Handle(new OnboardingCompletedIntegrationEvent(userId, "en_uk"), CancellationToken.None);
        await handler.Handle(new LanguagePairCreatedIntegrationEvent(userId, "en_uk"), CancellationToken.None);
        await handler.Handle(new LanguagePairCreatedIntegrationEvent(userId, "de_uk"), CancellationToken.None);

        var mainDecks = await db.Decks.Where(d => d.UserId == userId && d.IsMain).ToListAsync();
        Assert.Equal(2, mainDecks.Count);
        Assert.Contains(mainDecks, d => d.ActiveLanguagePair == "en_uk" && d.Name == DeckConstants.MainDeckName);
        Assert.Contains(mainDecks, d => d.ActiveLanguagePair == "de_uk" && d.Name == DeckConstants.MainDeckName);
    }
}
