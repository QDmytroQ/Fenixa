

namespace Study.Domain.DTO.Exercises
{
    public class MatchWordsExerciseDto : BaseExerciseDto
    {
        public List<MatchItemDto> Prompts { get; set; } = new();
        public List<MatchItemDto> Targets { get; set; } = new();
    }

    public class MatchItemDto
    {
        public Guid CardId { get; set; }
        public string Text { get; set; } = string.Empty;
    }
}
