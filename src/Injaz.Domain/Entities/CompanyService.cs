using Injaz.Domain.Common;
using Injaz.Domain.Enums;

namespace Injaz.Domain.Entities;

public class CompanyService : SoftDeleteEntity 
{
    public long CompanyId { get; set; }
    public required string ServiceName { get; set; }
    public required string Description { get; set; }
    public decimal Price { get; set; }
    public PriceType PriceType { get; set; } 
    public bool IsActive { get; set; } = true;
}
