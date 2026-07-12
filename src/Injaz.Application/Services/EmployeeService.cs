using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Domain.Entities;

namespace Injaz.Application.Services;

public interface IEmployeeService
{
    Task<EmployeeDto?> GetByIdAsync(long id);
    Task<IEnumerable<EmployeeDto>> GetByCompanyIdAsync(long companyId);
    Task<EmployeeDto> CreateAsync(long companyId, CreateEmployeeDto dto);
    Task<EmployeeDto> UpdateAsync(long id, UpdateEmployeeDto dto);
    Task DeleteAsync(long id);
}

public class EmployeeService : IEmployeeService
{
    private readonly IEmployeeRepository _repository;
    private readonly ICompanyRepository _companyRepository;

    public EmployeeService(IEmployeeRepository repository, ICompanyRepository companyRepository)
    {
        _repository = repository;
        _companyRepository = companyRepository;
    }

    public async Task<EmployeeDto?> GetByIdAsync(long id)
    {
        var employee = await _repository.GetByIdAsync(id);
        return employee == null ? null : MapToDto(employee);
    }

    public async Task<IEnumerable<EmployeeDto>> GetByCompanyIdAsync(long companyId)
    {
        var employees = await _repository.GetByCompanyIdAsync(companyId);
        return employees.Select(MapToDto);
    }

    public async Task<EmployeeDto> CreateAsync(long companyId, CreateEmployeeDto dto)
    {
        var company = await _companyRepository.GetByIdAsync(companyId);
        if (company != null)
        {
            var currentEmployees = await _repository.GetByCompanyIdAsync(companyId);
            var activeEmployeesCount = currentEmployees.Count(e => e.IsActive);
            
            if (activeEmployeesCount >= company.AllowedEmployees)
            {
                throw new Exception($"Cannot create employee. Tenant limit of {company.AllowedEmployees} active employees reached.");
            }
        }

        var employee = new Employee
        {
            CompanyId = companyId,
            EmployeeCode = Guid.NewGuid().ToString("N").Substring(0, 6).ToUpper(),
            FirstName = dto.FirstName,
            LastName = dto.LastName,
            PhoneNumber = dto.PhoneNumber,
            EmployeeAddressUrl = dto.EmployeeAddressUrl,
            StartedAt = dto.StartedAt,
            IsActive = dto.IsActive,
            PermitActive = dto.PermitActive,
            PermitEndAt = dto.PermitEndAt
        };
        var created = await _repository.AddAsync(employee);
        return MapToDto(created);
    }

    public async Task<EmployeeDto> UpdateAsync(long id, UpdateEmployeeDto dto)
    {
        var employee = await _repository.GetByIdAsync(id);
        if (employee == null) throw new Exception("Employee not found");

        employee.FirstName = dto.FirstName;
        employee.LastName = dto.LastName;
        employee.PhoneNumber = dto.PhoneNumber;
        employee.EmployeeAddressUrl = dto.EmployeeAddressUrl;
        employee.IsActive = dto.IsActive;
        employee.PermitActive = dto.PermitActive;
        employee.PermitEndAt = dto.PermitEndAt;

        await _repository.UpdateAsync(employee);
        return MapToDto(employee);
    }

    public async Task DeleteAsync(long id)
    {
        var employee = await _repository.GetByIdAsync(id);
        if (employee != null)
        {
            await _repository.DeleteAsync(employee);
        }
    }

    private EmployeeDto MapToDto(Employee employee)
    {
        return new EmployeeDto
        {
            Id = employee.Id,
            CompanyId = employee.CompanyId,
            EmployeeCode = employee.EmployeeCode,
            FirstName = employee.FirstName,
            LastName = employee.LastName,
            PhoneNumber = employee.PhoneNumber,
            EmployeeAddressUrl = employee.EmployeeAddressUrl,
            StartedAt = employee.StartedAt,
            IsActive = employee.IsActive,
            PermitActive = employee.PermitActive,
            PermitEndAt = employee.PermitEndAt
        };
    }
}
