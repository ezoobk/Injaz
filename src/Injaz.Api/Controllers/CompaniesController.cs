using System.Threading.Tasks;
using Injaz.Application.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Linq;
using Injaz.Infrastructure.Persistence;

namespace Injaz.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CompaniesController : ControllerBase
{
    private readonly ICompanyService _companyService;
    private readonly ICurrentUserService _currentUserService;
    private readonly InjazDbContext _dbContext;

    public CompaniesController(ICompanyService companyService, ICurrentUserService currentUserService, InjazDbContext dbContext)
    {
        _companyService = companyService;
        _currentUserService = currentUserService;
        _dbContext = dbContext;
    }

    [HttpPost]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> CreateCompany([FromBody] CreateCompanyDto dto)
    {
        var company = await _companyService.CreateCompanyAsync(dto);
        return Ok(company);
    }

    [HttpGet]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetAllCompanies([FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string? searchTerm = null, [FromQuery] bool? isActive = null, [FromQuery] bool? isSubscribed = null)
    {
        var query = _dbContext.Companies.AsQueryable();

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            query = query.Where(c => c.Name.Contains(searchTerm) || c.TenantSlug.Contains(searchTerm));
        }

        if (isActive.HasValue)
        {
            query = query.Where(c => c.IsActive == isActive.Value);
        }

        if (isSubscribed.HasValue)
        {
            query = query.Where(c => c.IsSubscriptionActive == isSubscribed.Value);
        }

        var totalCount = await query.CountAsync();

        var companies = await query
            .OrderByDescending(c => c.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var dtos = companies.Select(c => new CompanyDto
        {
            Id = c.Id,
            Name = c.Name,
            TenantSlug = c.TenantSlug,
            AllowedUsers = c.AllowedUsers,
            AllowedEmployees = c.AllowedEmployees,
            SubscriptionStartAt = c.SubscriptionStartAt,
            SubscriptionEndAt = c.SubscriptionEndAt,
            IsActive = c.IsActive,
            IsSubscriptionActive = c.IsSubscriptionActive,
            CommissionType = c.CommissionType,
            CommissionValue = c.CommissionValue
        }).ToList();

        return Ok(new PagedResult<CompanyDto>
        {
            Items = dtos,
            TotalCount = totalCount,
            CurrentPage = page,
            TotalPages = (int)System.Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    [HttpGet("{id}")]
    [Authorize(Roles = "SuperAdmin, CompanyAdmin")]
    public async Task<IActionResult> GetCompany(long id)
    {
        if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != id)
            return Forbid();

        var company = await _companyService.GetCompanyByIdAsync(id);
        if (company == null) return NotFound();
        return Ok(company);
    }

    [HttpGet("slug/{tenantSlug}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetCompanyBySlug(string tenantSlug)
    {
        var company = await _companyService.GetCompanyBySlugAsync(tenantSlug);
        if (company == null) return NotFound();
        return Ok(company);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> UpdateCompany(long id, [FromBody] UpdateCompanyDto dto)
    {
        try
        {
            var company = await _companyService.UpdateCompanyAsync(id, dto);
            return Ok(company);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }
}
