using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Study.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddStepFieldToCardProgressTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropPrimaryKey(
                name: "PK_card_progress",
                schema: "study",
                table: "card_progress");

            migrationBuilder.DropIndex(
                name: "IX_card_progress_UserId_NextReviewDate",
                schema: "study",
                table: "card_progress");

            migrationBuilder.DropIndex(
                name: "IX_card_progress_UserId_TargetLanguage",
                schema: "study",
                table: "card_progress");

            migrationBuilder.DropColumn(
                name: "Lapses",
                schema: "study",
                table: "card_progress");

            migrationBuilder.RenameTable(
                name: "card_progress",
                schema: "study",
                newName: "cards_progress",
                newSchema: "study");

            migrationBuilder.RenameColumn(
                name: "Reps",
                schema: "study",
                table: "cards_progress",
                newName: "Direction");

            migrationBuilder.AlterColumn<double>(
                name: "Stability",
                schema: "study",
                table: "cards_progress",
                type: "float",
                nullable: true,
                oldClrType: typeof(double),
                oldType: "float");

            migrationBuilder.AlterColumn<DateTimeOffset>(
                name: "LastReviewedAt",
                schema: "study",
                table: "cards_progress",
                type: "datetimeoffset",
                nullable: true,
                oldClrType: typeof(DateTimeOffset),
                oldType: "datetimeoffset");

            migrationBuilder.AlterColumn<double>(
                name: "Difficulty",
                schema: "study",
                table: "cards_progress",
                type: "float",
                nullable: true,
                oldClrType: typeof(double),
                oldType: "float");

            migrationBuilder.AddColumn<int>(
                name: "Step",
                schema: "study",
                table: "cards_progress",
                type: "int",
                nullable: true);

            migrationBuilder.AddPrimaryKey(
                name: "PK_cards_progress",
                schema: "study",
                table: "cards_progress",
                columns: new[] { "UserId", "CardId", "Direction" });

            migrationBuilder.CreateIndex(
                name: "IX_cards_progress_UserId_TargetLanguage_Direction_NextReviewDate",
                schema: "study",
                table: "cards_progress",
                columns: new[] { "UserId", "TargetLanguage", "Direction", "NextReviewDate" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropPrimaryKey(
                name: "PK_cards_progress",
                schema: "study",
                table: "cards_progress");

            migrationBuilder.DropIndex(
                name: "IX_cards_progress_UserId_TargetLanguage_Direction_NextReviewDate",
                schema: "study",
                table: "cards_progress");

            migrationBuilder.DropColumn(
                name: "Step",
                schema: "study",
                table: "cards_progress");

            migrationBuilder.RenameTable(
                name: "cards_progress",
                schema: "study",
                newName: "card_progress",
                newSchema: "study");

            migrationBuilder.RenameColumn(
                name: "Direction",
                schema: "study",
                table: "card_progress",
                newName: "Reps");

            migrationBuilder.AlterColumn<double>(
                name: "Stability",
                schema: "study",
                table: "card_progress",
                type: "float",
                nullable: false,
                defaultValue: 0.0,
                oldClrType: typeof(double),
                oldType: "float",
                oldNullable: true);

            migrationBuilder.AlterColumn<DateTimeOffset>(
                name: "LastReviewedAt",
                schema: "study",
                table: "card_progress",
                type: "datetimeoffset",
                nullable: false,
                defaultValue: new DateTimeOffset(new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified), new TimeSpan(0, 0, 0, 0, 0)),
                oldClrType: typeof(DateTimeOffset),
                oldType: "datetimeoffset",
                oldNullable: true);

            migrationBuilder.AlterColumn<double>(
                name: "Difficulty",
                schema: "study",
                table: "card_progress",
                type: "float",
                nullable: false,
                defaultValue: 0.0,
                oldClrType: typeof(double),
                oldType: "float",
                oldNullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Lapses",
                schema: "study",
                table: "card_progress",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddPrimaryKey(
                name: "PK_card_progress",
                schema: "study",
                table: "card_progress",
                columns: new[] { "UserId", "CardId" });

            migrationBuilder.CreateIndex(
                name: "IX_card_progress_UserId_NextReviewDate",
                schema: "study",
                table: "card_progress",
                columns: new[] { "UserId", "NextReviewDate" });

            migrationBuilder.CreateIndex(
                name: "IX_card_progress_UserId_TargetLanguage",
                schema: "study",
                table: "card_progress",
                columns: new[] { "UserId", "TargetLanguage" });
        }
    }
}
