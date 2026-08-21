using Study.Domain.Entities;
using Study.Persistence.Configurations;
using Microsoft.EntityFrameworkCore;

namespace Study.Persistence;

public sealed class StudyDbContext : DbContext
{
    public StudyDbContext(DbContextOptions<StudyDbContext> options) : base(options)
    {
    }

    public DbSet<CardProgress> CardProgress => Set<CardProgress>();
    public DbSet<LearningStatistics> LearningStatistics => Set<LearningStatistics>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema("study");
        modelBuilder.ApplyConfiguration(new CardProgressConfiguration());
        modelBuilder.ApplyConfiguration(new LearningStatisticsConfiguration());
    }
}
