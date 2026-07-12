using System;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Domain.Entities;

namespace Injaz.Application.Services;

public class CompanyService : ICompanyService
{
    private readonly ICompanyRepository _companyRepository;

    public CompanyService(ICompanyRepository companyRepository)
    {
        _companyRepository = companyRepository;
    }

    public async Task<CompanyDto> CreateCompanyAsync(CreateCompanyDto dto)
    {
        var company = new Company
        {
            Name = dto.Name,
            TenantSlug = dto.TenantSlug,
            AllowedUsers = dto.AllowedUsers,
            AllowedEmployees = dto.AllowedEmployees,
            IsActive = dto.IsActive,
            IsSubscriptionActive = dto.IsSubscriptionActive,
            SubscriptionStartAt = dto.SubscriptionStartAt,
            SubscriptionEndAt = dto.SubscriptionEndAt,
            CommissionType = dto.CommissionType,
            CommissionValue = dto.CommissionValue
        };

        var createdCompany = await _companyRepository.AddAsync(company);
        return MapToDto(createdCompany);
    }

    public async Task<CompanyDto?> GetCompanyByIdAsync(long id)
    {
        var company = await _companyRepository.GetByIdAsync(id);
        if (company == null) return null;
        return MapToDto(company);
    }

    public async Task<CompanyDto?> GetCompanyBySlugAsync(string slug)
    {
        var company = await _companyRepository.GetBySlugAsync(slug);
        if (company == null) return null;
        return MapToDto(company);
    }

    public async Task<System.Collections.Generic.IEnumerable<CompanyDto>> GetAllCompaniesAsync()
    {
        var companies = await _companyRepository.GetAllAsync();
        return System.Linq.Enumerable.Select(companies, MapToDto);
    }

    public async Task<CompanyDto> UpdateCompanyAsync(long id, UpdateCompanyDto dto)
    {
        var company = await _companyRepository.GetByIdAsync(id);
        if (company == null) throw new Exception("Company not found");

        company.Name = dto.Name;
        company.TenantSlug = dto.TenantSlug;
        company.AllowedUsers = dto.AllowedUsers;
        company.AllowedEmployees = dto.AllowedEmployees;
        company.SubscriptionStartAt = dto.SubscriptionStartAt;
        company.SubscriptionEndAt = dto.SubscriptionEndAt;
        company.IsActive = dto.IsActive;
        company.IsSubscriptionActive = dto.IsSubscriptionActive;
        company.CommissionType = dto.CommissionType;
        company.CommissionValue = dto.CommissionValue;

        await _companyRepository.UpdateAsync(company);
        return MapToDto(company);
    }

    private CompanyDto MapToDto(Company company)
    {
        return new CompanyDto
        {
            Id = company.Id,
            Name = company.Name,
            TenantSlug = company.TenantSlug,
            AllowedUsers = company.AllowedUsers,
            AllowedEmployees = company.AllowedEmployees,
            SubscriptionStartAt = company.SubscriptionStartAt,
            SubscriptionEndAt = company.SubscriptionEndAt,
            IsActive = company.IsActive,
            IsSubscriptionActive = company.IsSubscriptionActive,
            CommissionType = company.CommissionType,
            CommissionValue = company.CommissionValue
        };
    }
}
