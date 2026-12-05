
namespace Study.Domain.DTO.Exercises
{
    public class WriteWordExerciseDto : BaseExerciseDto
    {
        public string PromptText { get; set; } = string.Empty;
        public string TargetWord { get; set; } = string.Empty;
        public string AudioUrl { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
    }
}
