namespace Injaz.Application.DTOs;

public class CompanyDto
{
    public long Id { get; set; }
    public required string Name { get; set; }
    public required string TenantSlug { get; set; }
    public int AllowedUsers { get; set; }
    public int AllowedEmployees { get; set; }
    public System.DateTime SubscriptionStartAt { get; set; }
    public System.DateTime SubscriptionEndAt { get; set; }
    public bool IsActive { get; set; }
    public bool IsSubscriptionActive { get; set; }
    public Injaz.Domain.Enums.CommissionType CommissionType { get; set; }
    public decimal CommissionValue { get; set; }
}
