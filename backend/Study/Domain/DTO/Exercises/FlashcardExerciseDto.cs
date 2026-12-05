
using Study.Domain.Enums;

namespace Study.Domain.DTO.Exercises
{
    public class FlashcardExerciseDto : BaseExerciseDto
    {
        public string FrontText { get; set; } = string.Empty;
        public string BackText { get; set; } = string.Empty;
        public string ContextExample { get; set; } = string.Empty;
        public CardDirection Direction { get; set; }
        public string AudioUrl { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
    }
}
