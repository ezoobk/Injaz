using System.Threading.Tasks;
using Injaz.Application.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Injaz.Api.Controllers;

[ApiController]
[Route("api/Companies/{companyId}/services")]
[Authorize(Roles = "CompanyAdmin")]
public class CompanyServicesController : ControllerBase
{
    private readonly ICompanyServicesService _service;
    private readonly ICurrentUserService _currentUserService;

    public CompanyServicesController(ICompanyServicesService service, ICurrentUserService currentUserService)
    {
        _service = service;
        _currentUserService = currentUserService;
    }

    [HttpPost]
    public async Task<IActionResult> Create(long companyId, [FromBody] CreateCompanyServiceDto dto)
    {
        if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != companyId) return Forbid();

        var result = await _service.CreateAsync(companyId, dto);
        return Ok(result);
    }

    [HttpGet]
    public async Task<IActionResult> GetByCompanyId(long companyId)
    {
        if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != companyId) return Forbid();

        var results = await _service.GetByCompanyIdAsync(companyId);
        return Ok(results);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(long companyId, long id, [FromBody] UpdateCompanyServiceDto dto)
    {
        if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != companyId) return Forbid();

        try
        {
            var result = await _service.UpdateAsync(id, dto);
            return Ok(result);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(long companyId, long id)
    {
        if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != companyId) return Forbid();

        await _service.DeleteAsync(id);
        return NoContent();
    }
}
