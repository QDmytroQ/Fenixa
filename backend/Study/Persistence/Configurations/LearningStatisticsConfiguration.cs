using Study.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shared.Domain.Constants;

namespace Study.Persistence.Configurations;

public sealed class LearningStatisticsConfiguration : IEntityTypeConfiguration<LearningStatistics>
{
    public void Configure(EntityTypeBuilder<LearningStatistics> builder)
    {
        builder.ToTable("user_statistics");

        builder.HasKey(s => new { s.UserId, s.ActiveLanguagePair });

        builder.Property(s => s.ActiveLanguagePair)
            .IsRequired()
            .HasMaxLength(LanguagePairConstants.MaxLength);

        builder.Property(s => s.CurrentStreak)
            .IsRequired();

        builder.Property(s => s.LongestStreak)
            .IsRequired();

        builder.Property(s => s.LearnedCards)
            .IsRequired();

        builder.Property(s => s.ReviewedCards)
            .IsRequired();
    }
}
