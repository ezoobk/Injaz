using System;
using Injaz.Domain.Common;

namespace Injaz.Domain.Entities;

public class Company : SoftDeleteEntity 
{
    public required string Name { get; set; }
    public required string TenantSlug { get; set; } 
    public int AllowedUsers { get; set; }
    public int AllowedEmployees { get; set; }
    public DateTime SubscriptionStartAt { get; set; }
    public DateTime SubscriptionEndAt { get; set; }
    public bool IsActive { get; set; }
    public bool IsSubscriptionActive { get; set; }

    public Injaz.Domain.Enums.CommissionType CommissionType { get; set; } = Injaz.Domain.Enums.CommissionType.None;
    public decimal CommissionValue { get; set; } = 0; // The flat amount or the % value
    public int LastOrderSequence { get; set; } = 0;
}
