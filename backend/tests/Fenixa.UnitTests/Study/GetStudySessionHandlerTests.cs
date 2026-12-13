using System.Text.Json;
using Moq;
using Shared.Abstractions;
using Study.Domain.Entities;
using Study.Domain.Enums;
using Study.Domain.interfaces;
using Study.Features.GetStudySession;

namespace Fenixa.UnitTests.Study;

public sealed class GetStudySessionHandlerTests
{
    [Fact]
    public async Task Handle_WhenNoProgresses_ReturnsEmptyCardsAndSkipsContentReader()
    {
        var progressProviderMock = new Mock<ISessionProgressProvider>();
        progressProviderMock
            .Setup(p => p.GetProgressesForSessionAsync(It.IsAny<Guid>(), "en_uk", 12, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);

        var contentReaderMock = new Mock<ICardContentReader>(MockBehavior.Strict);

        var handler = new GetStudySessionHandler(progressProviderMock.Object, contentReaderMock.Object);
        var query = new GetStudySessionQuery(Guid.NewGuid(), "en_uk", 12);

        var result = await handler.Handle(query, CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Empty(result.Value.Cards);
        contentReaderMock.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task Handle_MapsProgressAndContentIntoStudyCardDtos_AndSkipsMissingContent()
    {
        var userId = Guid.NewGuid();
        var card1 = Guid.NewGuid();
        var card2 = Guid.NewGuid();
        var missingCard = Guid.NewGuid();

        var progresses = new List<CardProgress>
        {
            new()
            {
                UserId = userId,
                CardId = card1,
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.FrontToBack,
                Status = CardStatus.Review,
                Stability = 5.25
            },
            new()
            {
                UserId = userId,
                CardId = missingCard,
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.FrontToBack,
                Status = CardStatus.New
            },
            new()
            {
                UserId = userId,
                CardId = card2,
                ActiveLanguagePair = "en_uk",
                Direction = CardDirection.BackToFront,
                Status = CardStatus.New,
                Stability = null
            }
        };

        var progressProviderMock = new Mock<ISessionProgressProvider>();
        progressProviderMock
            .Setup(p => p.GetProgressesForSessionAsync(userId, "en_uk", 12, It.IsAny<CancellationToken>()))
            .ReturnsAsync(progresses);

        var contentReaderMock = new Mock<ICardContentReader>();
        contentReaderMock
            .Setup(r => r.GetByIdsAsync(It.IsAny<IReadOnlyList<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([
                new CardContentDetails(card1, "resilient", "стійкий", "Be resilient", "https://cdn/audio.mp3", "https://cdn/img.png"),
                new CardContentDetails(card2, "ephemeral", "ефемерний", null!, null!, null!)
            ]);

        var handler = new GetStudySessionHandler(progressProviderMock.Object, contentReaderMock.Object);
        var result = await handler.Handle(new GetStudySessionQuery(userId, "en_uk", 12), CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal(2, result.Value.Cards.Count);

        var first = result.Value.Cards[0];
        Assert.Equal(card1, first.CardId);
        Assert.Equal(CardDirection.FrontToBack, first.Direction);
        Assert.Equal("resilient", first.FrontText);
        Assert.Equal("стійкий", first.BackText);
        Assert.Equal("Be resilient", first.ContextExample);
        Assert.Equal("https://cdn/audio.mp3", first.AudioUrl);
        Assert.Equal("https://cdn/img.png", first.ImageUrl);
        Assert.Equal(CardStatus.Review, first.Status);
        Assert.Equal(5.25, first.Stability);

        var second = result.Value.Cards[1];
        Assert.Equal(card2, second.CardId);
        Assert.Equal(CardDirection.BackToFront, second.Direction);
        Assert.Equal(string.Empty, second.ContextExample);
        Assert.Equal(string.Empty, second.AudioUrl);
        Assert.Equal(string.Empty, second.ImageUrl);
        Assert.Equal(CardStatus.New, second.Status);
        Assert.Null(second.Stability);
    }

    [Fact]
    public void GetStudySessionResponse_SerializesDirectionAndStatusAsStrings()
    {
        var response = new GetStudySessionResponse([
            new StudyCardDto(
                Guid.NewGuid(),
                CardDirection.BackToFront,
                "hello",
                "привіт",
                "Say hello",
                string.Empty,
                string.Empty,
                CardStatus.Relearning,
                2.5)
        ]);

        var json = JsonSerializer.Serialize(response);

        Assert.Contains("\"Direction\":\"BackToFront\"", json);
        Assert.Contains("\"Status\":\"Relearning\"", json);
    }

    [Theory]
    [InlineData("en_uk", 1, true)]
    [InlineData("en_uk", 12, true)]
    [InlineData("", 12, false)]
    [InlineData("12345678901234567", 12, false)]
    [InlineData("en_uk", 0, false)]
    [InlineData("en_uk", -1, false)]
    [InlineData("en_uk", 13, false)]
    public void Validator_ValidatesQueryParameters(string pair, int maxCards, bool expectedValid)
    {
        var validator = new GetStudySessionQueryValidator();
        var result = validator.Validate(new GetStudySessionQuery(Guid.NewGuid(), pair, maxCards));

        Assert.Equal(expectedValid, result.IsValid);
    }

    [Fact]
    public void Validator_EmptyUserId_FailsValidation()
    {
        var validator = new GetStudySessionQueryValidator();
        var result = validator.Validate(new GetStudySessionQuery(Guid.Empty, "en_uk", 12));

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(GetStudySessionQuery.UserId));
    }
}
