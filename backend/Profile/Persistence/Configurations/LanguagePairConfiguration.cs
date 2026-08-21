using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Profile.Domain.Entities;

namespace Profile.Persistence.Configurations;

public sealed class LanguagePairConfiguration : IEntityTypeConfiguration<LanguagePair>
{
    public void Configure(EntityTypeBuilder<LanguagePair> builder)
    {
        builder.ToTable("language_pairs");

        builder.HasKey(pair => pair.Id);

        builder.Property(pair => pair.LearningLanguage)
            .IsRequired()
            .HasMaxLength(2);

        builder.Property(pair => pair.TranslationLanguage)
            .IsRequired()
            .HasMaxLength(2);

        builder.Property(pair => pair.CreatedAt)
            .IsRequired();

        builder.HasIndex(pair => new { pair.UserId, pair.LearningLanguage, pair.TranslationLanguage })
            .IsUnique();
    }
}
