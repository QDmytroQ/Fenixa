using Study.Domain.Entities;

namespace Study.Domain.interfaces
{
    public interface ISessionProgressProvider
    {
        Task<List<CardProgress>> GetProgressesForSessionAsync(
            Guid userId,
            string activeLanguagePair,
            int maxCards,
            CancellationToken cancellationToken);
    }
}
