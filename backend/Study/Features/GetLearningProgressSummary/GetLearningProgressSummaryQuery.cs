using MediatR;

namespace Study.Features.GetStudyCardCounts;

public sealed record GetLearningProgressSummaryQuery(
    Guid UserId,
    string ActiveLanguagePair) : IRequest<GetLearningProgressSummaryResponse>;

public sealed record GetLearningProgressSummaryResponse(
    int ToRepeatToday,
    int InLearning,
    int WellMastered);
