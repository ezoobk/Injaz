using System;
using Injaz.Domain.Common;

namespace Injaz.Domain.Entities;

public class Employee : SoftDeleteEntity 
{
    public required string EmployeeCode { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string PhoneNumber { get; set; } 
    public required string EmployeeAddressUrl { get; set; }
    public DateTime StartedAt { get; set; }
    public bool IsActive { get; set; }
    public bool PermitActive { get; set; }
    public DateTime PermitEndAt { get; set; }
    public long CompanyId { get; set; }
}
