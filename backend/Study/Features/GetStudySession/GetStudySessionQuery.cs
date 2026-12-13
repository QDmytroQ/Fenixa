using MediatR;
using Shared.OperationResults;
using Study.Domain.Enums;

namespace Study.Features.GetStudySession;

public sealed record GetStudySessionQuery(
    Guid UserId,
    string ActiveLanguagePair,
    int MaxCards) : IRequest<Result<GetStudySessionResponse>>;

public sealed record StudyCardDto(
    Guid CardId,
    CardDirection Direction,
    string FrontText,
    string BackText,
    string ContextExample,
    string AudioUrl,
    string ImageUrl,
    CardStatus Status,
    double? Stability);

public sealed record GetStudySessionResponse(IReadOnlyList<StudyCardDto> Cards);
