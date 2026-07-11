using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Injaz.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddOrderNavigationToFinancialInfo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_OrderFinancialInfos_OrderId",
                table: "OrderFinancialInfos",
                column: "OrderId");

            migrationBuilder.AddForeignKey(
                name: "FK_OrderFinancialInfos_Orders_OrderId",
                table: "OrderFinancialInfos",
                column: "OrderId",
                principalTable: "Orders",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_OrderFinancialInfos_Orders_OrderId",
                table: "OrderFinancialInfos");

            migrationBuilder.DropIndex(
                name: "IX_OrderFinancialInfos_OrderId",
                table: "OrderFinancialInfos");
        }
    }
}
