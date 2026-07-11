using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Injaz.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class UpdateOrderItemNavigations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM OrderItems WHERE CompanyServiceId NOT IN (SELECT Id FROM CompanyServices);");

            migrationBuilder.CreateIndex(
                name: "IX_OrderItems_CompanyServiceId",
                table: "OrderItems",
                column: "CompanyServiceId");

            migrationBuilder.AddForeignKey(
                name: "FK_OrderItems_CompanyServices_CompanyServiceId",
                table: "OrderItems",
                column: "CompanyServiceId",
                principalTable: "CompanyServices",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_OrderItems_CompanyServices_CompanyServiceId",
                table: "OrderItems");

            migrationBuilder.DropIndex(
                name: "IX_OrderItems_CompanyServiceId",
                table: "OrderItems");
        }
    }
}
