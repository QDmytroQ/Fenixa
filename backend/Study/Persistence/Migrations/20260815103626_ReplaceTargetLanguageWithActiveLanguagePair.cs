using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Study.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ReplaceTargetLanguageWithActiveLanguagePair : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropPrimaryKey(
                name: "PK_user_statistics",
                schema: "study",
                table: "user_statistics");

            migrationBuilder.RenameColumn(
                name: "TargetLanguage",
                schema: "study",
                table: "cards_progress",
                newName: "ActiveLanguagePair");

            migrationBuilder.RenameIndex(
                name: "IX_cards_progress_UserId_TargetLanguage_Direction_NextReviewDate",
                schema: "study",
                table: "cards_progress",
                newName: "IX_cards_progress_UserId_ActiveLanguagePair_Direction_NextReviewDate");

            migrationBuilder.AddColumn<string>(
                name: "ActiveLanguagePair",
                schema: "study",
                table: "user_statistics",
                type: "nvarchar(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddPrimaryKey(
                name: "PK_user_statistics",
                schema: "study",
                table: "user_statistics",
                columns: new[] { "UserId", "ActiveLanguagePair" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropPrimaryKey(
                name: "PK_user_statistics",
                schema: "study",
                table: "user_statistics");

            migrationBuilder.DropColumn(
                name: "ActiveLanguagePair",
                schema: "study",
                table: "user_statistics");

            migrationBuilder.RenameColumn(
                name: "ActiveLanguagePair",
                schema: "study",
                table: "cards_progress",
                newName: "TargetLanguage");

            migrationBuilder.RenameIndex(
                name: "IX_cards_progress_UserId_ActiveLanguagePair_Direction_NextReviewDate",
                schema: "study",
                table: "cards_progress",
                newName: "IX_cards_progress_UserId_TargetLanguage_Direction_NextReviewDate");

            migrationBuilder.AddPrimaryKey(
                name: "PK_user_statistics",
                schema: "study",
                table: "user_statistics",
                column: "UserId");
        }
    }
}
