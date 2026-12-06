using System.Text.Json;
using Study.Domain.DTO.Exercises;
using Study.Domain.Enums;
using Study.Features.GetStudySession;

namespace Fenixa.UnitTests.Study;

public sealed class ExercisePolymorphicSerializationTests
{
    [Fact]
    public void GetStudySessionResponse_SerializesAndDeserializesAllPolymorphicExerciseTypes()
    {
        var card1 = Guid.NewGuid();
        var card2 = Guid.NewGuid();

        var exercises = new List<BaseExerciseDto>
        {
            new FlashcardExerciseDto
            {
                CardIds = [card1],
                Direction = CardDirection.FrontToBack,
                IsFsrsTarget = true,
                FrontText = "apple",
                BackText = "яблуко",
                ContextExample = "An apple a day"
            },
            new FillInTheBlankExerciseDto
            {
                CardIds = [card1],
                Direction = CardDirection.FrontToBack,
                IsFsrsTarget = false,
                SentenceWithBlank = "An ___ a day",
                WordToInsert = "apple"
            },
            new WriteWordExerciseDto
            {
                CardIds = [card2],
                Direction = CardDirection.BackToFront,
                IsFsrsTarget = false,
                PromptText = "книга",
                TargetWord = "book"
            },
            new MatchWordsExerciseDto
            {
                CardIds = [card1, card2],
                IsFsrsTarget = false,
                Prompts = [new MatchItemDto { CardId = card1, Text = "apple" }],
                Targets = [new MatchItemDto { CardId = card1, Text = "яблуко" }]
            }
        };

        var response = new GetStudySessionResponse(exercises);
        var json = JsonSerializer.Serialize(response);

        Assert.Contains("\"type\":\"flashcard\"", json);
        Assert.Contains("\"type\":\"fillInTheBlank\"", json);
        Assert.Contains("\"type\":\"writeWord\"", json);
        Assert.Contains("\"type\":\"matchWords\"", json);

        var deserialized = JsonSerializer.Deserialize<GetStudySessionResponse>(json);
        Assert.NotNull(deserialized);
        Assert.Equal(4, deserialized!.Cards.Count);
        Assert.IsType<FlashcardExerciseDto>(deserialized.Cards[0]);
        Assert.IsType<FillInTheBlankExerciseDto>(deserialized.Cards[1]);
        Assert.IsType<WriteWordExerciseDto>(deserialized.Cards[2]);
        Assert.IsType<MatchWordsExerciseDto>(deserialized.Cards[3]);
    }
}
