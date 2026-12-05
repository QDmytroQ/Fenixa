using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Profile.Persistence.Migrations;

/// <summary>Restores the current pair for onboarded users created before language pairs became explicit.</summary>
[DbContext(typeof(ProfileDbContext))]
[Migration("20260922000000_BackfillActiveLanguagePairs")]
public partial class BackfillActiveLanguagePairs : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            ;WITH FirstLanguagePair AS
            (
                SELECT
                    [UserId],
                    [LearningLanguage],
                    [TranslationLanguage],
                    ROW_NUMBER() OVER (PARTITION BY [UserId] ORDER BY [CreatedAt], [Id]) AS [RowNumber]
                FROM [profile].[language_pairs]
            )
            UPDATE [settings]
            SET [ActiveLanguagePair] = CONCAT([pair].[LearningLanguage], '_', [pair].[TranslationLanguage])
            FROM [profile].[user_settings] AS [settings]
            INNER JOIN FirstLanguagePair AS [pair]
                ON [pair].[UserId] = [settings].[UserId]
                AND [pair].[RowNumber] = 1
            WHERE [settings].[IsOnboardingCompleted] = 1
              AND ([settings].[ActiveLanguagePair] IS NULL OR [settings].[ActiveLanguagePair] = '');
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
    }
}
