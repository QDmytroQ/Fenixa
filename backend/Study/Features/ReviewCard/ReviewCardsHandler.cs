using FluentValidation;
using FSRS.Core;
using FSRS.Core.Constants;
using FSRS.Core.Enums;
using FSRS.Core.Interfaces;
using FSRS.Core.Models;
using FSRS.Core.Services;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Study.Domain.Entities;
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

    public ReviewCardsHandler(StudyDbContext context, TimeProvider timeProvider, IScheduler scheduler)
    {
        _context = context;
        _timeProvider = timeProvider;
        _scheduler = scheduler;
    }

    public async Task<ReviewCardsResponse> Handle(ReviewCardsCommand request, CancellationToken cancellationToken)
    {
        var now = _timeProvider.GetUtcNow().UtcDateTime;

        var cardIds = request.Reviews.Select(r => r.CardId).ToList();


        var existingProgresses = await _context.CardProgress
            .Where(cp => cp.UserId == request.UserId && cardIds.Contains(cp.CardId))
            .ToDictionaryAsync(cp => new { cp.CardId, cp.Direction }, cancellationToken);

        var responseItems = new List<CardReviewResultItem>();

        foreach (var reviewItem in request.Reviews)
        {
            var key = new { reviewItem.CardId, reviewItem.Direction };

            if (!existingProgresses.TryGetValue(key, out var progressEntity))
            {
                continue;
            }

            var fsrsCard = new Card
            {
                CardId = progressEntity.CardId,
                State = (State)progressEntity.Status,
                Due = progressEntity.NextReviewDate.DateTime,
                Stability = progressEntity.Stability,
                Difficulty = progressEntity.Difficulty,
                Step = progressEntity.Step,
                LastReview = progressEntity.LastReviewedAt == null ? progressEntity!.LastReviewedAt!.Value.DateTime : DateTime.Now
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
