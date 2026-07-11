using System;

namespace Injaz.Application.DTOs;

public class EmployeeDto
{
    public long Id { get; set; }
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

public class CreateEmployeeDto
{
    public string FirstName { get; set; }
    public string LastName { get; set; }
    public string PhoneNumber { get; set; } 
    public string EmployeeAddressUrl { get; set; }
    public DateTime StartedAt { get; set; }
    public bool IsActive { get; set; }
    public bool PermitActive { get; set; }
    public DateTime PermitEndAt { get; set; }
}

public class UpdateEmployeeDto
{
    public string FirstName { get; set; }
    public string LastName { get; set; }
    public string PhoneNumber { get; set; } 
    public string EmployeeAddressUrl { get; set; }
    public bool IsActive { get; set; }
    public bool PermitActive { get; set; }
    public DateTime PermitEndAt { get; set; }
}
