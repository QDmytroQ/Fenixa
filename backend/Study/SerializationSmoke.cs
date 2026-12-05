using System.Text.Json;
using Study.Domain.DTO.Exercises;
using Study.Domain.Enums;
using Study.Features.GetStudySession;

internal static class SerializationSmoke
{
    internal static string SampleSessionJson()
    {
        var flash = new FlashcardExerciseDto
        {
            CardIds = [Guid.Parse("11111111-1111-1111-1111-111111111111")],
            Direction = CardDirection.FrontToBack,
            IsFsrsTarget = true,
            FrontText = "hello",
            BackText = "privet",
            ContextExample = "Say hello",
            AudioUrl = "",
            ImageUrl = "",
        };

        var response = new GetStudySessionResponse([flash]);
        return JsonSerializer.Serialize(response);
    }
}
