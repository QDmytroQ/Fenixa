using Study.Domain.Entities;
using Study.Domain.Enums;

namespace Study.Infrastructure;


public interface IFsrsScheduler
{
    CardProgress ScheduleReview(CardProgress progress, ReviewRating rating, DateTimeOffset reviewedAt);
}
