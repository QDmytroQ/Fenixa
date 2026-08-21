using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Content.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ReplaceTargetLanguageWithActiveLanguagePair : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "TargetLanguage",
                schema: "content",
                table: "decks",
                newName: "ActiveLanguagePair");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "ActiveLanguagePair",
                schema: "content",
                table: "decks",
                newName: "TargetLanguage");
        }
    }
}
