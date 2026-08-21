using Profile.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shared.Domain.Constants;

namespace Profile.Persistence.Configurations;

public sealed class AppSettingsConfiguration : IEntityTypeConfiguration<AppSettings>
{
    public void Configure(EntityTypeBuilder<AppSettings> builder)
    {
        builder.ToTable("user_settings");

        builder.HasKey(s => s.UserId);

        builder.Property(s => s.Timezone)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(s => s.Theme)
            .IsRequired()
            .HasMaxLength(32);

        builder.Property(s => s.AppLanguage)
            .IsRequired()
            .HasMaxLength(16);

        builder.Property(s => s.ActiveLanguagePair)
            .IsRequired()
            .HasMaxLength(LanguagePairConstants.MaxLength);

        builder.Property(s => s.DailyReminderTime)
            .IsRequired()
            .HasMaxLength(8);

        builder.Property(s => s.IsOnboardingCompleted)
            .IsRequired();
    }
}
