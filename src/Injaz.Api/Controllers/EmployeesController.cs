using System.Threading.Tasks;
using Injaz.Application.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Injaz.Api.Controllers;

[ApiController]
[Route("api/Companies/{companyId}/employees")]
[Authorize(Roles = "CompanyAdmin, CompanyUser")]
public class EmployeesController : ControllerBase
{
    private readonly IEmployeeService _service;
    private readonly ICurrentUserService _currentUserService;

    public EmployeesController(IEmployeeService service, ICurrentUserService currentUserService)
    {
        _service = service;
        _currentUserService = currentUserService;
    }

    [HttpPost]
    public async Task<IActionResult> Create(long companyId, [FromBody] CreateEmployeeDto dto)
    {
        if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != companyId) return Forbid();

        try
        {
            var result = await _service.CreateAsync(companyId, dto);
            return Ok(result);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetByCompanyId(long companyId)
    {
        if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != companyId) return Forbid();

        var results = await _service.GetByCompanyIdAsync(companyId);
        return Ok(results);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(long companyId, long id, [FromBody] UpdateEmployeeDto dto)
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
