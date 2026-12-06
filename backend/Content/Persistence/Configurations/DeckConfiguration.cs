using Content.Domain.Entities;
using Content.Domain.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Content.Persistence.Configurations;

public sealed class DeckConfiguration : IEntityTypeConfiguration<Deck>
{
    public void Configure(EntityTypeBuilder<Deck> builder)
    {
        builder.ToTable("decks");

        builder.HasKey(d => d.Id);

        builder.Property(d => d.UserId)
            .IsRequired();

        builder.Property(d => d.Name)
            .IsRequired()
            .HasMaxLength(DeckConstants.DeckNameMaxLength)
            .UseCollation("SQL_Latin1_General_CP1_CI_AS");

        builder.Property(d => d.ActiveLanguagePair)
            .IsRequired()
            .HasMaxLength(DeckConstants.ActiveLanguagePairMaxLength);

        builder.Property(d => d.IsPublic)
            .IsRequired();

        builder.HasMany(d => d.Cards)
            .WithOne(c => c.Deck)
            .HasForeignKey(c => c.DeckId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(d => d.UserId);
        builder.HasIndex(d => new { d.UserId, d.ActiveLanguagePair, d.Name }).IsUnique();
        builder.HasIndex(d => new { d.UserId, d.ActiveLanguagePair })
            .IsUnique()
            .HasFilter("[IsMain] = 1");
    }
}
