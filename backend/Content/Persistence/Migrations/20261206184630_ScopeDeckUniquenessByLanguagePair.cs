using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Content.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ScopeDeckUniquenessByLanguagePair : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_decks_UserId_Name",
                schema: "content",
                table: "decks");

            migrationBuilder.CreateIndex(
                name: "IX_decks_UserId_ActiveLanguagePair",
                schema: "content",
                table: "decks",
                columns: new[] { "UserId", "ActiveLanguagePair" },
                unique: true,
                filter: "[IsMain] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_decks_UserId_ActiveLanguagePair_Name",
                schema: "content",
                table: "decks",
                columns: new[] { "UserId", "ActiveLanguagePair", "Name" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_decks_UserId_ActiveLanguagePair",
                schema: "content",
                table: "decks");

            migrationBuilder.DropIndex(
                name: "IX_decks_UserId_ActiveLanguagePair_Name",
                schema: "content",
                table: "decks");

            migrationBuilder.CreateIndex(
                name: "IX_decks_UserId_Name",
                schema: "content",
                table: "decks",
                columns: new[] { "UserId", "Name" },
                unique: true);
        }
    }
}
