using System.Collections.Generic;
using Injaz.Domain.Common;

namespace Injaz.Domain.Entities;

public class SettlementBatch : SoftDeleteEntity
{
    public required string EntityType { get; set; } // e.g., 'Tenant' or 'Driver'
    public long EntityId { get; set; }
    public decimal TotalAmount { get; set; }
    public string? PaymentMethod { get; set; }
    public string? ProcessedByUserId { get; set; }
    public required string ReferenceNumber { get; set; }

    public ICollection<OrderFinancialInfo> TenantFinancialRecords { get; set; } = new List<OrderFinancialInfo>();
    public ICollection<OrderFinancialInfo> DriverFinancialRecords { get; set; } = new List<OrderFinancialInfo>();
}
