using System;

namespace Injaz.Application.DTOs;

public class EmployeeDto
{
    public long Id { get; set; }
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

public class CreateEmployeeDto
{
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string PhoneNumber { get; set; } 
    public required string EmployeeAddressUrl { get; set; }
    public DateTime StartedAt { get; set; }
    public bool IsActive { get; set; }
    public bool PermitActive { get; set; }
    public DateTime PermitEndAt { get; set; }
}

public class UpdateEmployeeDto
{
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string PhoneNumber { get; set; } 
    public required string EmployeeAddressUrl { get; set; }
    public bool IsActive { get; set; }
    public bool PermitActive { get; set; }
    public DateTime PermitEndAt { get; set; }
}
