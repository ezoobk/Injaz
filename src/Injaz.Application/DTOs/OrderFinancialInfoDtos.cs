using Injaz.Domain.Enums;

namespace Injaz.Application.DTOs;

public class OrderFinancialInfoDto
{
    public long Id { get; set; }
    public long OrderId { get; set; }
    public decimal ServiceFee { get; set; }
    public decimal? ExtraFees { get; set; }
    public decimal? CollectedAmount { get; set; }
    public decimal DeliveryFee { get; set; }
    public decimal Commission { get; set; }
    public PaymentMethod PaymentMethod { get; set; } 
    public bool CustomerPaid { get; set; }
    public bool IsCompanyPaid { get; set; }
    public bool IsDriverPaid { get; set; }
    public long CompanyId { get; set; }
    public string? OrderCode { get; set; }
    public string? CustomerName { get; set; }
    public long? DriverId { get; set; }
    public string? DriverName { get; set; }
    public decimal ExpectedTotal { get; set; }
    public string? CustomerPhone { get; set; }
    public string? ServicesRequested { get; set; }
    public string? AssignedEmployees { get; set; }
    public Injaz.Domain.Enums.DeliveryFeeStrategy DeliveryFeeStrategy { get; set; }
    public decimal ExtraFeeAmount { get; set; }
    public Injaz.Domain.Enums.FinancialAdjustmentType ExtraFeeType { get; set; }
    public string? AdjustmentReason { get; set; }
}

public class AdjustFinancialsDto
{
    public decimal Amount { get; set; }
    public Injaz.Domain.Enums.FinancialAdjustmentType Type { get; set; }
    public string? Reason { get; set; }
}

public class CreateOrderFinancialInfoDto
{
    public decimal ServiceFee { get; set; }
    public decimal? ExtraFees { get; set; }
    public decimal DeliveryFee { get; set; }
    public decimal Commission { get; set; }
    public PaymentMethod PaymentMethod { get; set; } 
    public bool CustomerPaid { get; set; }
    public bool IsCompanyPaid { get; set; }
    public bool IsDriverPaid { get; set; }
}

public class FinancialQueryParameters
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public string? SearchTerm { get; set; }
    public bool? IsSettled { get; set; }
    public int? TenantId { get; set; }
    public string? SettlementStatus { get; set; }
}

public class GlobalFinancialKpiDto
{
    public decimal TotalPlatformRevenue { get; set; }
    public decimal TotalOwedToCompanies { get; set; }
    public decimal TotalOwedToDrivers { get; set; }
}

public class CompanyFinancialKpiDto
{
    public decimal TotalRevenue { get; set; }
    public decimal NetEarnings { get; set; }
    public decimal PendingPayouts { get; set; }
}

public class DriverFinancialKpiDto
{
    public decimal TotalEarned { get; set; }
    public decimal PendingPayouts { get; set; }
}

public class SettlementReceiptDto
{
    public string ReceiptNumber { get; set; } = string.Empty;
    public DateTime SettlementDate { get; set; }
    public string SettledEntityName { get; set; } = string.Empty;
    public decimal TotalAmountSettled { get; set; }
    public string Type { get; set; } = string.Empty;
    public List<ReceiptItemDto> Items { get; set; } = new();
}

public class ReceiptItemDto
{
    public string OrderCode { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerPhone { get; set; } = string.Empty;
    public string ServicesRequested { get; set; } = string.Empty;
    public decimal ServiceFee { get; set; }
    public decimal DeliveryFee { get; set; }
    public decimal Commission { get; set; }
    public decimal CollectedAmount { get; set; }
    public decimal TotalCalculated { get; set; }
    public string AssignedEmployees { get; set; } = string.Empty;
    public decimal ExtraFeeAmount { get; set; }
    public Injaz.Domain.Enums.FinancialAdjustmentType ExtraFeeType { get; set; }
}

public class SettlementLogDto
{
    public long Id { get; set; }
    public string OrderCode { get; set; } = string.Empty;
    public long CompanyId { get; set; }
    public string? CompanyName { get; set; }
    public long? DriverId { get; set; }
    public string? DriverName { get; set; }
    public decimal ServiceFee { get; set; }
    public decimal DeliveryFee { get; set; }
    public decimal Commission { get; set; }
    public decimal? ExtraFees { get; set; }
    public decimal ExtraFeeAmount { get; set; }
    public Injaz.Domain.Enums.FinancialAdjustmentType ExtraFeeType { get; set; }
    public bool IsCompanyPaid { get; set; }
    public bool IsDriverPaid { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public decimal? CollectedAmount { get; set; }
    public int DeliveryFeeStrategy { get; set; }
    public string ServicesRequested { get; set; } = string.Empty;
    public string AssignedEmployees { get; set; } = string.Empty;
}

public class SettlementBatchDto
{
    public long Id { get; set; }
    public string EntityType { get; set; } = string.Empty;
    public long EntityId { get; set; }
    public decimal TotalAmount { get; set; }
    public string? PaymentMethod { get; set; }
    public string? ProcessedByUserId { get; set; }
    public DateTime CreatedAt { get; set; }
    public string ReferenceNumber { get; set; } = string.Empty;
    public string? EntityName { get; set; }
    public List<ReceiptItemDto> Items { get; set; } = new();
}
