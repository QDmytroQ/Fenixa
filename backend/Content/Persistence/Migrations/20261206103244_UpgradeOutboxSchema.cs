using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Content.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class UpgradeOutboxSchema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                UPDATE [content].[OutboxMessages] SET [Type] = LEFT([Type], 255) WHERE LEN([Type]) > 255;
                UPDATE [content].[OutboxMessages] SET [Error] = LEFT([Error], 1500) WHERE LEN([Error]) > 1500;
                """);

            migrationBuilder.AlterColumn<string>(
                name: "Type",
                schema: "content",
                table: "OutboxMessages",
                type: "nvarchar(255)",
                maxLength: 255,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AlterColumn<string>(
                name: "Error",
                schema: "content",
                table: "OutboxMessages",
                type: "nvarchar(1500)",
                maxLength: 1500,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)",
                oldNullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "FailedOnUtc",
                schema: "content",
                table: "OutboxMessages",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "NextRetryAtUtc",
                schema: "content",
                table: "OutboxMessages",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RetryCount",
                schema: "content",
                table: "OutboxMessages",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateIndex(
                name: "IX_OutboxMessages_NextRetryAtUtc_OccurredOnUtc",
                schema: "content",
                table: "OutboxMessages",
                columns: new[] { "NextRetryAtUtc", "OccurredOnUtc" },
                filter: "[ProcessedOnUtc] IS NULL AND [FailedOnUtc] IS NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_OutboxMessages_NextRetryAtUtc_OccurredOnUtc",
                schema: "content",
                table: "OutboxMessages");

            migrationBuilder.DropColumn(
                name: "FailedOnUtc",
                schema: "content",
                table: "OutboxMessages");

            migrationBuilder.DropColumn(
                name: "NextRetryAtUtc",
                schema: "content",
                table: "OutboxMessages");

            migrationBuilder.DropColumn(
                name: "RetryCount",
                schema: "content",
                table: "OutboxMessages");

            migrationBuilder.AlterColumn<string>(
                name: "Type",
                schema: "content",
                table: "OutboxMessages",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(255)",
                oldMaxLength: 255);

            migrationBuilder.AlterColumn<string>(
                name: "Error",
                schema: "content",
                table: "OutboxMessages",
                type: "nvarchar(max)",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(1500)",
                oldMaxLength: 1500,
                oldNullable: true);
        }
    }
}
