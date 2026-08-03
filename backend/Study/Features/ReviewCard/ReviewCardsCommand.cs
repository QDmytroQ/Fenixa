using MediatR;
using Study.Domain.Enums;

namespace Study.Features.ReviewCard;

public sealed record ReviewCardsCommand(
    Guid UserId,
    List<CardReviewItem> Reviews
) : IRequest<ReviewCardsResponse>;

public sealed record ReviewCardsResponse(List<CardReviewResultItem> Results);

public sealed record CardReviewResultItem(Guid CardId, CardDirection Direction, DateTime NextDue);
