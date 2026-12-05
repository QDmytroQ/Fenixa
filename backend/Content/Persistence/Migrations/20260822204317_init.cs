using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Content.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class init : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "content");

            migrationBuilder.CreateTable(
                name: "decks",
                schema: "content",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false, collation: "SQL_Latin1_General_CP1_CI_AS"),
                    ActiveLanguagePair = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    IsMain = table.Column<bool>(type: "bit", nullable: false),
                    IsPublic = table.Column<bool>(type: "bit", nullable: false),
                    Code = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_decks", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "tags",
                schema: "content",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tags", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "cards",
                schema: "content",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    DeckId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    FrontText = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false, collation: "SQL_Latin1_General_CP1_CI_AS"),
                    BackText = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false, collation: "SQL_Latin1_General_CP1_CI_AS"),
                    ContextExample = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false, collation: "SQL_Latin1_General_CP1_CI_AS"),
                    AudioUrl = table.Column<string>(type: "nvarchar(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_cards", x => x.Id);
                    table.ForeignKey(
                        name: "FK_cards_decks_DeckId",
                        column: x => x.DeckId,
                        principalSchema: "content",
                        principalTable: "decks",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "card_tags",
                schema: "content",
                columns: table => new
                {
                    CardId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TagId = table.Column<Guid>(type: "uniqueidentifier", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_card_tags", x => new { x.CardId, x.TagId });
                    table.ForeignKey(
                        name: "FK_card_tags_cards_CardId",
                        column: x => x.CardId,
                        principalSchema: "content",
                        principalTable: "cards",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_card_tags_tags_TagId",
                        column: x => x.TagId,
                        principalSchema: "content",
                        principalTable: "tags",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_card_tags_TagId",
                schema: "content",
                table: "card_tags",
                column: "TagId");

            migrationBuilder.CreateIndex(
                name: "IX_cards_DeckId_FrontText",
                schema: "content",
                table: "cards",
                columns: new[] { "DeckId", "FrontText" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_decks_UserId",
                schema: "content",
                table: "decks",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_decks_UserId_Name",
                schema: "content",
                table: "decks",
                columns: new[] { "UserId", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tags_Name",
                schema: "content",
                table: "tags",
                column: "Name",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "card_tags",
                schema: "content");

            migrationBuilder.DropTable(
                name: "cards",
                schema: "content");

            migrationBuilder.DropTable(
                name: "tags",
                schema: "content");

            migrationBuilder.DropTable(
                name: "decks",
                schema: "content");
        }
    }
}
