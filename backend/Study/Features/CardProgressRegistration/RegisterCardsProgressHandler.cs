using MediatR;
using Study.Domain.Entities;
using Study.Domain.Enums;
using Study.Persistence;

namespace Study.Features.CardProgressRegistration
{
    public class RegisterCardsProgressHandler : IRequestHandler<RegisterCardsProgressCommand>
    {
        private readonly StudyDbContext _studyContext;

        public RegisterCardsProgressHandler(StudyDbContext studyContext)
        {
            _studyContext = studyContext;
        }

        public async Task Handle(RegisterCardsProgressCommand request, CancellationToken cancellationToken)
        {
            var now = DateTimeOffset.UtcNow;

            var progresses = new List<CardProgress>(request.Cards.Count * 2);

            foreach (var card in request.Cards)
            {
                progresses.Add(CreateProgress(request.UserId, card, CardDirection.FrontToBack, now));
                progresses.Add(CreateProgress(request.UserId, card, CardDirection.BackToFront, now));
            }

            _studyContext.ChangeTracker.AutoDetectChangesEnabled = false;

            try
            {
                _studyContext.CardProgress.AddRange(progresses);
                await _studyContext.SaveChangesAsync(cancellationToken);
            }
            finally
            {
                _studyContext.ChangeTracker.AutoDetectChangesEnabled = true;
            }
        }
        private static CardProgress CreateProgress(
            Guid userId,
            CardRegistrationInfo card,
            CardDirection direction,
            DateTimeOffset now)
        {
            return new CardProgress
            {
                UserId = userId,
                CardId = card.CardId,
                ActiveLanguagePair = card.ActiveLanguagePair,
                Direction = direction,

                Status = CardStatus.New,
                Step = null,
                NextReviewDate = now,
                LastReviewedAt = null,
                Stability = null,
                Difficulty = null,
            };
        }
    }
}
