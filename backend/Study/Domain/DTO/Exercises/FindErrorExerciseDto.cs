

namespace Study.Domain.DTO.Exercises
{
    public class FindErrorExerciseDto : BaseExerciseDto
    {
        public string SentenceWithError { get; set; } = string.Empty;
        public string CorrectSentence { get; set; } = string.Empty;
        public string ErrorWord { get; set; } = string.Empty;
        public string CorrectWord { get; set; } = string.Empty;
    }
}
