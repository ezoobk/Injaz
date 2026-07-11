using System.Collections.Generic;
using Injaz.Domain.Common;

namespace Injaz.Domain.Entities;

public class SettlementBatch : SoftDeleteEntity
{
    public string EntityType { get; set; } = string.Empty; // e.g., 'Tenant' or 'Driver'
    public long EntityId { get; set; }
    public decimal TotalAmount { get; set; }
    public string? PaymentMethod { get; set; }
    public string? ProcessedByUserId { get; set; }
    public string ReferenceNumber { get; set; } = string.Empty;

    public ICollection<OrderFinancialInfo> TenantFinancialRecords { get; set; } = new List<OrderFinancialInfo>();
    public ICollection<OrderFinancialInfo> DriverFinancialRecords { get; set; } = new List<OrderFinancialInfo>();
}
