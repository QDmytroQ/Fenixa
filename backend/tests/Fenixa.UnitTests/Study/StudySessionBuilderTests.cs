using Shared.Abstractions;
using Study.Domain.DTO.Exercises;
using Study.Domain.Entities;
using Study.Domain.Enums;
using Study.Features.GetStudySession;

namespace Fenixa.UnitTests.Study;

public sealed class StudySessionBuilderTests
{
    private readonly StudySessionBuilder _builder = new();

    [Fact]
    public void BuildSession_WhenNoMatchingContent_ReturnsEmptyList()
    {
        var progresses = new List<CardProgress>
        {
            new()
            {
                UserId = Guid.NewGuid(),
                CardId = Guid.NewGuid(),
                Direction = CardDirection.FrontToBack,
                ActiveLanguagePair = "en_uk"
            }
        };

        var result = _builder.BuildSession(progresses, new Dictionary<Guid, CardContentDetails>());

        Assert.Empty(result);
    }

    [Fact]
    public void BuildSession_SingleCard_GeneratesFlashcardAndExtraExerciseWithoutMatchWords()
    {
        var cardId = Guid.NewGuid();
        var progresses = new List<CardProgress>
        {
            new()
            {
                UserId = Guid.NewGuid(),
                CardId = cardId,
                Direction = CardDirection.FrontToBack,
                ActiveLanguagePair = "en_uk",
                Status = CardStatus.New
            }
        };

        var contentMap = new Dictionary<Guid, CardContentDetails>
        {
            [cardId] = new(cardId, "hello", "привіт", "Say hello", "", "")
        };

        var session = _builder.BuildSession(progresses, contentMap);

        Assert.Single(session.OfType<FlashcardExerciseDto>(), f => f.IsFsrsTarget);
        Assert.Empty(session.OfType<MatchWordsExerciseDto>());
        Assert.Single(session, e => !e.IsFsrsTarget);
    }

    [Fact]
    public void BuildSession_FiveCardsWithHighStability_GeneratesFullBlockAndFinalReviewBuffer()
    {
        var userId = Guid.NewGuid();
        var progresses = new List<CardProgress>();
        var contentMap = new Dictionary<Guid, CardContentDetails>();

        for (var i = 1; i <= 5; i++)
        {
            var cardId = Guid.NewGuid();
            progresses.Add(new CardProgress
            {
                UserId = userId,
                CardId = cardId,
                Direction = CardDirection.FrontToBack,
                ActiveLanguagePair = "en_uk",
                Status = CardStatus.Review,
                Stability = 3.0 + i
            });

            contentMap[cardId] = new CardContentDetails(
                cardId,
                $"front{i}",
                $"back{i}",
                $"Sentence with back{i} inside",
                string.Empty,
                string.Empty);
        }

        var session = _builder.BuildSession(progresses, contentMap);

        var fsrsFlashcards = session.OfType<FlashcardExerciseDto>().Where(f => f.IsFsrsTarget).ToList();
        var bufferFlashcards = session.OfType<FlashcardExerciseDto>().Where(f => !f.IsFsrsTarget).ToList();
        var matchExercises = session.OfType<MatchWordsExerciseDto>().ToList();
        var fillExercises = session.OfType<FillInTheBlankExerciseDto>().ToList();
        var writeExercises = session.OfType<WriteWordExerciseDto>().ToList();

        Assert.Equal(5, fsrsFlashcards.Count);
        Assert.NotEmpty(bufferFlashcards);
        Assert.Equal(2, matchExercises.Count);
        Assert.Single(writeExercises);
        Assert.Single(fillExercises);
        Assert.Contains("___", fillExercises[0].SentenceWithBlank);
        Assert.IsType<MatchWordsExerciseDto>(session.Last());
    }
}
