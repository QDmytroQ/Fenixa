using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Profile.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ReplaceTargetLanguageWithActiveLanguagePair : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "TargetLanguage",
                schema: "profile",
                table: "user_settings",
                newName: "ActiveLanguagePair");

            migrationBuilder.AddColumn<bool>(
                name: "IsOnboardingCompleted",
                schema: "profile",
                table: "user_settings",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsOnboardingCompleted",
                schema: "profile",
                table: "user_settings");

            migrationBuilder.RenameColumn(
                name: "ActiveLanguagePair",
                schema: "profile",
                table: "user_settings",
                newName: "TargetLanguage");
        }
    }
}
