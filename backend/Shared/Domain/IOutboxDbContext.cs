using Microsoft.EntityFrameworkCore;


namespace Shared.Domain
{
    public interface IOutboxDbContext
    {
        DbSet<OutboxMessage> OutboxMessages { get; }

        Task<int> SaveChangesAsync(CancellationToken cancellationToken);
    }
}
