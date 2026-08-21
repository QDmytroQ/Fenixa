using Study.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Study.Persistence.Configurations;

public sealed class CardProgressConfiguration : IEntityTypeConfiguration<CardProgress>
{
    public void Configure(EntityTypeBuilder<CardProgress> builder)
    {
        builder.ToTable("cards_progress");

        builder.HasKey(cp => new { cp.UserId, cp.CardId, cp.Direction });
        
        builder.Property(cp => cp.ActiveLanguagePair)
            .IsRequired()
            .HasMaxLength(16);

        builder.Property(cp => cp.Status)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(32);

        builder.Property(cp => cp.Direction)
            .IsRequired()
            .HasConversion<int>();

        builder.Property(cp => cp.NextReviewDate)
            .IsRequired();

        builder.Property(cp => cp.Step)
        .IsRequired(false);

        builder.Property(cp => cp.LastReviewedAt)
            .IsRequired(false);

        builder.Property(cp => cp.Stability)
            .IsRequired(false);

        builder.Property(cp => cp.Difficulty)
            .IsRequired(false);

        builder.HasIndex(cp => new
        {
            cp.UserId,
            cp.ActiveLanguagePair,
            cp.Direction,
            cp.NextReviewDate
        });
    }
}
