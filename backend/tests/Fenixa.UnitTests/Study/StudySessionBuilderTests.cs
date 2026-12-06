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
            [cardId] = new(cardId, "hello", "привіт", "Say hello", "https://cdn.test/hello.mp3", "https://cdn.test/hello.png")
        };

        var session = _builder.BuildSession(progresses, contentMap);

        Assert.Single(session.OfType<FlashcardExerciseDto>(), f => f.IsFsrsTarget);
        Assert.Empty(session.OfType<MatchWordsExerciseDto>());
        var writeExercise = Assert.Single(session.OfType<WriteWordExerciseDto>());
        Assert.False(writeExercise.IsFsrsTarget);
        Assert.Equal("hello", writeExercise.PromptText);
        Assert.Equal("привіт", writeExercise.TargetWord);
        Assert.Equal("https://cdn.test/hello.mp3", writeExercise.AudioUrl);
        Assert.Equal("https://cdn.test/hello.png", writeExercise.ImageUrl);
    }

    [Fact]
    public void BuildSession_SingleCardBackToFront_AlignsWriteWordPromptTargetAndAudio()
    {
        var cardId = Guid.NewGuid();
        var progresses = new List<CardProgress>
        {
            new()
            {
                UserId = Guid.NewGuid(),
                CardId = cardId,
                Direction = CardDirection.BackToFront,
                ActiveLanguagePair = "en_uk",
                Status = CardStatus.New
            }
        };

        var contentMap = new Dictionary<Guid, CardContentDetails>
        {
            [cardId] = new(cardId, "hello", "привіт", "Say hello", "https://cdn.test/hello.mp3", "https://cdn.test/hello.png")
        };

        var session = _builder.BuildSession(progresses, contentMap);

        var writeExercise = Assert.Single(session.OfType<WriteWordExerciseDto>());
        Assert.Equal(CardDirection.BackToFront, writeExercise.Direction);
        Assert.Equal("привіт", writeExercise.PromptText);
        Assert.Equal("hello", writeExercise.TargetWord);
        Assert.Equal(string.Empty, writeExercise.AudioUrl);
        Assert.Equal("https://cdn.test/hello.png", writeExercise.ImageUrl);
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
                $"Sentence with front{i} inside",
                string.Empty,
                $"https://cdn.test/{i}.png");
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
        Assert.StartsWith("front", fillExercises[0].WordToInsert);
        Assert.StartsWith("back", fillExercises[0].Translation);
        Assert.StartsWith("https://cdn.test/", fillExercises[0].ImageUrl);
        Assert.IsType<MatchWordsExerciseDto>(session.Last());
    }

    [Fact]
    public void BuildSession_WhenContextDoesNotContainFrontText_FallsBackToWriteWordInsteadOfBrokenBlank()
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
                "Unrelated context sentence",
                string.Empty,
                string.Empty);
        }

        var session = _builder.BuildSession(progresses, contentMap);

        Assert.Empty(session.OfType<FillInTheBlankExerciseDto>());
        Assert.Equal(2, session.OfType<WriteWordExerciseDto>().Count());
    }
}
