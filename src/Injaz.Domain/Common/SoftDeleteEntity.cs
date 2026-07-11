using System;

namespace Injaz.Domain.Common;

public abstract class SoftDeleteEntity : AuditableEntity 
{
    public bool IsDeleted { get; set; }
    public long? DeletedBy { get; set; }
    public DateTime? DeletedAt { get; set; }
}
