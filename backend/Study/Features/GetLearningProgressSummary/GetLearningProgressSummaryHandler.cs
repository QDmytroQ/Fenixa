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

        // Групуємо всі записи прогресу за ID картки безпосередньо в базі даних
        var cardStates = await _studyContext.CardProgress
            .Where(x => x.UserId == request.UserId && x.ActiveLanguagePair == request.ActiveLanguagePair)
            .GroupBy(x => x.CardId)
            .Select(g => new
            {
                // 1. Картка потребує повторення, якщо ХОЧА Б ОДНА її сторона має час <= now
                NeedsRepeat = g.Any(x => x.NextReviewDate <= now),

                // 2. Картка в процесі, якщо хоча б одна сторона НЕ є Review (New, Learning, Relearning)
                HasUnmasteredSides = g.Any(x => x.Status != CardStatus.Review),

                // 3. Картка вивчена, якщо ОБИДВІ сторони мають статус Review (і не потребують повторення)
                IsFullyMastered = g.All(x => x.Status == CardStatus.Review)
            })
            .ToListAsync(cancellationToken);

        // Тепер підраховуємо фінальну статистику в пам'яті (без дублікатів)
        // Пріоритет 1: Якщо треба повторити сьогодні
        var toRepeatToday = cardStates.Count(x => x.NeedsRepeat);

        // Пріоритет 2: Час не настав, але картка ще не повністю вивчена
        var inLearning = cardStates.Count(x => !x.NeedsRepeat && x.HasUnmasteredSides);

        // Пріоритет 3: Час не настав і обидві сторони ідеально вивчені
        var wellMastered = cardStates.Count(x => !x.NeedsRepeat && x.IsFullyMastered);

        return new GetLearningProgressSummaryResponse(toRepeatToday, inLearning, wellMastered);
    }
}
