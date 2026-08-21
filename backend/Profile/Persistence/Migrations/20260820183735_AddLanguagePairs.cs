using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Profile.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddLanguagePairs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "language_pairs",
                schema: "profile",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    LearningLanguage = table.Column<string>(type: "nvarchar(2)", maxLength: 2, nullable: false),
                    TranslationLanguage = table.Column<string>(type: "nvarchar(2)", maxLength: 2, nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_language_pairs", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_language_pairs_UserId_LearningLanguage_TranslationLanguage",
                schema: "profile",
                table: "language_pairs",
                columns: new[] { "UserId", "LearningLanguage", "TranslationLanguage" },
                unique: true);

            migrationBuilder.Sql("""
                INSERT INTO [profile].[language_pairs]
                    ([Id], [UserId], [LearningLanguage], [TranslationLanguage], [CreatedAt])
                SELECT
                    NEWID(),
                    [UserId],
                    LEFT([ActiveLanguagePair], 2),
                    RIGHT([ActiveLanguagePair], 2),
                    SYSUTCDATETIME()
                FROM [profile].[user_settings]
                WHERE [IsOnboardingCompleted] = 1
                  AND [ActiveLanguagePair] LIKE '[a-z][a-z]_[a-z][a-z]';
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "language_pairs",
                schema: "profile");
        }
    }
}
