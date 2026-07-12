using Injaz.Domain.Common;

namespace Injaz.Domain.Entities;

public class OrderItem : SoftDeleteEntity 
{
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public long CompanyId { get; set; }
    public long CompanyServiceId { get; set; }
    public CompanyService CompanyService { get; set; } = null!;
    public int Quantity { get; set; }
    public decimal Price { get; set; } 
}
