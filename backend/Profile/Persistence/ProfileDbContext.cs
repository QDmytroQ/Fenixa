using Profile.Domain.Entities;
using Profile.Persistence.Configurations;
using Microsoft.EntityFrameworkCore;

namespace Profile.Persistence;

public sealed class ProfileDbContext : DbContext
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
