using Microsoft.EntityFrameworkCore;
using Profile.Domain.Entities;
using Profile.Persistence.Configurations;
using Shared.Domain;
using Shared.Persistence.Configurations;

namespace Profile.Persistence;

public sealed class ProfileDbContext : DbContext, IOutboxDbContext
{
    public ProfileDbContext(DbContextOptions<ProfileDbContext> options) : base(options)
    {
    }

    public DbSet<AppSettings> AppSettings => Set<AppSettings>();
    public DbSet<LanguagePair> LanguagePairs => Set<LanguagePair>();
    public DbSet<OutboxMessage> OutboxMessages => Set<OutboxMessage>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema("profile");
        modelBuilder.ApplyConfiguration(new AppSettingsConfiguration());
        modelBuilder.ApplyConfiguration(new LanguagePairConfiguration());
        modelBuilder.ApplyConfiguration(new OutboxMessageConfiguration());
    }
}
