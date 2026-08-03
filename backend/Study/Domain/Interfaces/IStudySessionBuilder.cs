using Shared.Abstractions;
using Study.Domain.DTO.Exercises;
using Study.Domain.Entities;

namespace Study.Domain.Interfaces
{
    public interface IStudySessionBuilder
    {
        List<BaseExerciseDto> BuildSession(List<CardProgress> progresses, Dictionary<Guid, CardContentDetails> contentMap);
    }
}
