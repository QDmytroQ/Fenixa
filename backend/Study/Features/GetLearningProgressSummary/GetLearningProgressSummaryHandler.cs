using MediatR;
using Microsoft.EntityFrameworkCore;
using Study.Domain.Enums;
using Study.Persistence;

namespace Study.Features.GetStudyCardCounts;

public sealed class GetLearningProgressSummaryHandler
    : IRequestHandler<GetLearningProgressSummaryQuery, GetLearningProgressSummaryResponse>
{
    private readonly StudyDbContext _studyContext;
    private readonly TimeProvider _timeProvider;

    public GetLearningProgressSummaryHandler(StudyDbContext studyContext, TimeProvider timeProvider)
    {
        _studyContext = studyContext;
        _timeProvider = timeProvider;
    }

    public async Task<GetLearningProgressSummaryResponse> Handle(
        GetLearningProgressSummaryQuery request,
        CancellationToken cancellationToken)
    {
        var now = _timeProvider.GetUtcNow();
        var twoMonthsFromNow = now.AddMonths(2);

        var progresses = _studyContext.CardProgress
            .Where(x => x.UserId == request.UserId && x.ActiveLanguagePair == request.ActiveLanguagePair);

        var toRepeatToday = await progresses
            .CountAsync(x => x.NextReviewDate <= now, cancellationToken);

        var inLearning = await progresses
            .CountAsync(
                x => (x.Status == CardStatus.Learning || x.Status == CardStatus.Relearning)
                     && x.NextReviewDate > now
                     && x.NextReviewDate < twoMonthsFromNow,
                cancellationToken);

        var wellMastered = await progresses
            .CountAsync(
                x => (x.Status == CardStatus.Review && x.NextReviewDate > now)
                     || ((x.Status == CardStatus.Learning || x.Status == CardStatus.Relearning)
                         && x.NextReviewDate >= twoMonthsFromNow),
                cancellationToken);

        return new GetLearningProgressSummaryResponse(toRepeatToday, inLearning, wellMastered);
    }
}
