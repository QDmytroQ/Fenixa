using Study.Domain.Enums;
using System.Text.Json.Serialization;

namespace Study.Domain.DTO.Exercises;

[JsonPolymorphic(TypeDiscriminatorPropertyName = "type")]
[JsonDerivedType(typeof(FlashcardExerciseDto), "flashcard")]
[JsonDerivedType(typeof(FillInTheBlankExerciseDto), "fillInTheBlank")]
[JsonDerivedType(typeof(MatchWordsExerciseDto), "matchWords")]
[JsonDerivedType(typeof(WriteWordExerciseDto), "writeWord")]
public abstract class BaseExerciseDto
{
    public List<Guid> CardIds { get; set; } = new();
    public bool IsFsrsTarget { get; set; }
}

