
namespace Study.Domain.DTO.Exercises
{
    public class FillInTheBlankExerciseDto : BaseExerciseDto
    {
        public string SentenceWithBlank { get; set; } = string.Empty;
        public string WordToInsert { get; set; } = string.Empty;
        public string Translation { get; set; } = string.Empty;

        public string ImageUrl { get; set; } = string.Empty;

    }
}
