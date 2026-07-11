using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Injaz.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddFinancialAdjustments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AdjustmentReason",
                table: "OrderFinancialInfos",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "ExtraFeeAmount",
                table: "OrderFinancialInfos",
                type: "decimal(18,2)",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<int>(
                name: "ExtraFeeType",
                table: "OrderFinancialInfos",
                type: "int",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AdjustmentReason",
                table: "OrderFinancialInfos");

            migrationBuilder.DropColumn(
                name: "ExtraFeeAmount",
                table: "OrderFinancialInfos");

            migrationBuilder.DropColumn(
                name: "ExtraFeeType",
                table: "OrderFinancialInfos");
        }
    }
}
