using Injaz.Domain.Enums;
using Injaz.Domain.Common;

namespace Injaz.Domain.Entities;

public class OrderFinancialInfo : SoftDeleteEntity 
{
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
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
    public decimal ExtraFeeAmount { get; set; } = 0;
    public FinancialAdjustmentType ExtraFeeType { get; set; } = FinancialAdjustmentType.None;
    public string? AdjustmentReason { get; set; }

    public long? TenantSettlementBatchId { get; set; }
    public SettlementBatch? TenantSettlementBatch { get; set; }

    public long? DriverSettlementBatchId { get; set; }
    public SettlementBatch? DriverSettlementBatch { get; set; }
}
