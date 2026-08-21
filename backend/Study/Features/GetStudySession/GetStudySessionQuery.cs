using MediatR;
using Study.Domain.DTO.Exercises;
using Study.Domain.Enums;
namespace Study.Features.GetStudySession;

public sealed record GetStudySessionQuery(
    Guid UserId,
    string ActiveLanguagePair,
    int MaxCards) : IRequest<GetStudySessionResponse>;

public sealed record StudyCardDto(
    Guid CardId,
    CardDirection Direction,
    string FrontText,
    string BackText,
    string ContextExample,
    string AudioUrl,
    string Status);

public sealed record GetStudySessionResponse(IReadOnlyList<BaseExerciseDto> Cards);
