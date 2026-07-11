using System;
using Injaz.Domain.Common;

namespace Injaz.Domain.Entities;

public class Employee : SoftDeleteEntity 
{
    public string EmployeeCode { get; set; }
    public string FirstName { get; set; }
    public string LastName { get; set; }
    public string PhoneNumber { get; set; } 
    public string EmployeeAddressUrl { get; set; }
    public DateTime StartedAt { get; set; }
    public bool IsActive { get; set; }
    public bool PermitActive { get; set; }
    public DateTime PermitEndAt { get; set; }
    public long CompanyId { get; set; }
}
