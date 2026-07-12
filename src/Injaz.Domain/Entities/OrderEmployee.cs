using Injaz.Domain.Common;

namespace Injaz.Domain.Entities;

public class OrderEmployee : SoftDeleteEntity 
{
    public long OrderId { get; set; }
    public long EmployeeId { get; set; }
    public long CompanyId { get; set; }
    public virtual Employee Employee { get; set; } = null!;
}
