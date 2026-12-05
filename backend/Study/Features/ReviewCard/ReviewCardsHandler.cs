using FluentValidation;
using FSRS.Core.Enums;
using FSRS.Core.Interfaces;
using FSRS.Core.Models;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Study.Domain.Enums;
using Study.Persistence;

namespace Study.Features.ReviewCard;

public sealed class ReviewCardCommandValidator : AbstractValidator<ReviewCardsCommand>
{
    public ReviewCardCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.Reviews).NotEmpty();
    }
}

public sealed class ReviewCardsHandler : IRequestHandler<ReviewCardsCommand, ReviewCardsResponse>
{
    private readonly StudyDbContext _context;
    private readonly TimeProvider _timeProvider;
    private readonly IScheduler _scheduler;
    private readonly ILogger<ReviewCardsHandler> _logger;

    public ReviewCardsHandler(StudyDbContext context, TimeProvider timeProvider, IScheduler scheduler, ILogger<ReviewCardsHandler> logger)
    {
        _context = context;
        _timeProvider = timeProvider;
        _scheduler = scheduler;
        _logger = logger;
    }

    public async Task<ReviewCardsResponse> Handle(ReviewCardsCommand request, CancellationToken cancellationToken)
    {
        var now = _timeProvider.GetUtcNow().UtcDateTime;

        var cardIds = request.Reviews.Select(r => r.CardId).ToList();

        var existingProgresses = await _context.CardProgress
            .Where(cp => cp.UserId == request.UserId && cardIds.Contains(cp.CardId))
            .ToDictionaryAsync(cp => (cp.CardId, cp.Direction), cancellationToken);

        var responseItems = new List<CardReviewResultItem>(request.Reviews.Count);

        foreach (var reviewItem in request.Reviews)
        {
            var key = (reviewItem.CardId, reviewItem.Direction);

            if (!existingProgresses.TryGetValue(key, out var progressEntity))
            {
                _logger.LogWarning(
                    "Спроба оновити неіснуючий прогрес. UserId: {UserId}, CardId: {CardId}, Direction: {Direction}",
                    request.UserId, reviewItem.CardId, reviewItem.Direction);
                continue;
            }

            var fsrsState = progressEntity.Status == CardStatus.New
                ? State.Learning
                : (State)progressEntity.Status;

            var fsrsCard = new Card
            {
                CardId = progressEntity.CardId,
                State = fsrsState,
                Due = progressEntity.NextReviewDate.DateTime,
                Stability = progressEntity.Stability,
                Difficulty = progressEntity.Difficulty,
                Step = progressEntity.Step,
                LastReview = progressEntity.LastReviewedAt?.DateTime ?? now
            };

            var fsrsRating = (Rating)reviewItem.Rating;

            var reviewResult = _scheduler.ReviewCard(fsrsCard, fsrsRating, now);
            var updatedCard = reviewResult.UpdatedCard;

            progressEntity.Status = (CardStatus)updatedCard.State;
            progressEntity.NextReviewDate = updatedCard.Due;
            progressEntity.Stability = updatedCard.Stability;
            progressEntity.Difficulty = updatedCard.Difficulty;
            progressEntity.Step = updatedCard.Step;
            progressEntity.LastReviewedAt = updatedCard.LastReview;

            responseItems.Add(new CardReviewResultItem(reviewItem.CardId, reviewItem.Direction, updatedCard.Due));
        }

        await _context.SaveChangesAsync(cancellationToken);

        return new ReviewCardsResponse(responseItems);
    }
}
