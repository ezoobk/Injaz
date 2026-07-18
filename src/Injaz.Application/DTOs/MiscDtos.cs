using System.Collections.Generic;

namespace Injaz.Application.DTOs;

public class AssignOrderDto
{
    public long? DriverId { get; set; }
    public List<long> EmployeeIds { get; set; } = new();
    public decimal DeliveryFee { get; set; }
    public Injaz.Domain.Enums.DeliveryFeeStrategy DeliveryFeeStrategy { get; set; }
}

public class UpdateOrderStatusDto
{
    public Injaz.Domain.Enums.OrderStatus Status { get; set; }
    public decimal? CollectedAmount { get; set; }
    public System.DateTime? ServiceStartsAt { get; set; }
    public System.DateTime? ServiceEndsAt { get; set; }
}

public class UpdateCompanyDto
{
    public required string Name { get; set; }
    public required string TenantSlug { get; set; }
    public int AllowedUsers { get; set; }
    public int AllowedEmployees { get; set; }
    public System.DateTime SubscriptionStartAt { get; set; }
    public System.DateTime SubscriptionEndAt { get; set; }
    public bool IsActive { get; set; }
    public bool IsSubscriptionActive { get; set; }
    public Injaz.Domain.Enums.CommissionType CommissionType { get; set; } = Injaz.Domain.Enums.CommissionType.None;
    public decimal CommissionValue { get; set; } = 0;
}

public class OverrideDeliveryDto
{
    public decimal DeliveryFee { get; set; }
    public Injaz.Domain.Enums.DeliveryFeeStrategy DeliveryFeeStrategy { get; set; }
}

public class AssignDriverDto
{
    public long DriverId { get; set; }
    public decimal? DeliveryFee { get; set; }
    public Injaz.Domain.Enums.DeliveryFeeStrategy? DeliveryFeeStrategy { get; set; }
}

public class OrderQueryParameters
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public string? SearchTerm { get; set; }
    public string? Status { get; set; }
}

public class PagedResult<T>
{
    public IEnumerable<T> Items { get; set; } = new List<T>();
    public int TotalCount { get; set; }
    public int TotalPages { get; set; }
    public int CurrentPage { get; set; }
}
