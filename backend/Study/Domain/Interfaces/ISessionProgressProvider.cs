using Study.Domain.Entities;

namespace Study.Domain.interfaces
{
    public interface ISessionProgressProvider
    {
        Task<List<CardProgress>> GetProgressesForSessionAsync(
            Guid userId,
            string targetLanguage,
            int maxCards,
            CancellationToken cancellationToken);
    }
}
