using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Injaz.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddSettlementBatches : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<long>(
                name: "SettlementBatchId",
                table: "OrderFinancialInfos",
                type: "bigint",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "SettlementBatches",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EntityType = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    EntityId = table.Column<long>(type: "bigint", nullable: false),
                    TotalAmount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    PaymentMethod = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ProcessedByUserId = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false),
                    DeletedBy = table.Column<long>(type: "bigint", nullable: true),
                    DeletedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SettlementBatches", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_OrderFinancialInfos_SettlementBatchId",
                table: "OrderFinancialInfos",
                column: "SettlementBatchId");

            migrationBuilder.AddForeignKey(
                name: "FK_OrderFinancialInfos_SettlementBatches_SettlementBatchId",
                table: "OrderFinancialInfos",
                column: "SettlementBatchId",
                principalTable: "SettlementBatches",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_OrderFinancialInfos_SettlementBatches_SettlementBatchId",
                table: "OrderFinancialInfos");

            migrationBuilder.DropTable(
                name: "SettlementBatches");

            migrationBuilder.DropIndex(
                name: "IX_OrderFinancialInfos_SettlementBatchId",
                table: "OrderFinancialInfos");

            migrationBuilder.DropColumn(
                name: "SettlementBatchId",
                table: "OrderFinancialInfos");
        }
    }
}
