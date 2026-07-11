using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Injaz.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RemoveCompanyDeliveryFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DefaultDeliveryFee",
                table: "Companies");

            migrationBuilder.DropColumn(
                name: "DeliveryFeeStrategy",
                table: "Companies");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "DefaultDeliveryFee",
                table: "Companies",
                type: "decimal(18,2)",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<int>(
                name: "DeliveryFeeStrategy",
                table: "Companies",
                type: "int",
                nullable: false,
                defaultValue: 0);
        }
    }
}
