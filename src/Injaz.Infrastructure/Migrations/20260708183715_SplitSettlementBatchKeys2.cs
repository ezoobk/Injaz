using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Injaz.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class SplitSettlementBatchKeys2 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_OrderFinancialInfos_SettlementBatches_SettlementBatchId",
                table: "OrderFinancialInfos");

            migrationBuilder.RenameColumn(
                name: "SettlementBatchId",
                table: "OrderFinancialInfos",
                newName: "TenantSettlementBatchId");

            migrationBuilder.RenameIndex(
                name: "IX_OrderFinancialInfos_SettlementBatchId",
                table: "OrderFinancialInfos",
                newName: "IX_OrderFinancialInfos_TenantSettlementBatchId");

            migrationBuilder.AddColumn<long>(
                name: "DriverSettlementBatchId",
                table: "OrderFinancialInfos",
                type: "bigint",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_OrderFinancialInfos_DriverSettlementBatchId",
                table: "OrderFinancialInfos",
                column: "DriverSettlementBatchId");

            migrationBuilder.AddForeignKey(
                name: "FK_OrderFinancialInfos_SettlementBatches_DriverSettlementBatchId",
                table: "OrderFinancialInfos",
                column: "DriverSettlementBatchId",
                principalTable: "SettlementBatches",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_OrderFinancialInfos_SettlementBatches_TenantSettlementBatchId",
                table: "OrderFinancialInfos",
                column: "TenantSettlementBatchId",
                principalTable: "SettlementBatches",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_OrderFinancialInfos_SettlementBatches_DriverSettlementBatchId",
                table: "OrderFinancialInfos");

            migrationBuilder.DropForeignKey(
                name: "FK_OrderFinancialInfos_SettlementBatches_TenantSettlementBatchId",
                table: "OrderFinancialInfos");

            migrationBuilder.DropIndex(
                name: "IX_OrderFinancialInfos_DriverSettlementBatchId",
                table: "OrderFinancialInfos");

            migrationBuilder.DropColumn(
                name: "DriverSettlementBatchId",
                table: "OrderFinancialInfos");

            migrationBuilder.RenameColumn(
                name: "TenantSettlementBatchId",
                table: "OrderFinancialInfos",
                newName: "SettlementBatchId");

            migrationBuilder.RenameIndex(
                name: "IX_OrderFinancialInfos_TenantSettlementBatchId",
                table: "OrderFinancialInfos",
                newName: "IX_OrderFinancialInfos_SettlementBatchId");

            migrationBuilder.AddForeignKey(
                name: "FK_OrderFinancialInfos_SettlementBatches_SettlementBatchId",
                table: "OrderFinancialInfos",
                column: "SettlementBatchId",
                principalTable: "SettlementBatches",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
