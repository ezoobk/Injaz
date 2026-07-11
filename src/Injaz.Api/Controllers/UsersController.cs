using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.DTOs;
using Injaz.Application.Services;
using Injaz.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Injaz.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin, CompanyAdmin")]
public class UsersController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly ICurrentUserService _currentUserService;

    public UsersController(IUserService userService, ICurrentUserService currentUserService)
    {
        _userService = userService;
        _currentUserService = currentUserService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string? filterContext = null, [FromQuery] long? tenantId = null)
    {
        var result = await _userService.GetUsersAsync(
            page, 
            pageSize, 
            filterContext, 
            tenantId, 
            _currentUserService.Role, 
            _currentUserService.CompanyId
        );

        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(long id)
    {
        var user = await _userService.GetUserByIdAsync(id);
        if (user == null) return NotFound();

        if (_currentUserService.Role != "SuperAdmin" && user.CompanyId.HasValue && _currentUserService.CompanyId != user.CompanyId.Value)
            return Forbid();

        return Ok(user);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateUserRequestDto request)
    {
        try
        {
            if (_currentUserService.Role == "CompanyAdmin")
            {
                request.CompanyId = _currentUserService.CompanyId;
                if (request.Role == Injaz.Domain.Enums.UserRole.SuperAdmin)
                    return Forbid();
            }

            var user = await _userService.CreateUserAsync(request);
            return Ok(user);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(long id, [FromBody] UpdateUserRequestDto request)
    {
        try
        {
            var existingUser = await _userService.GetUserByIdAsync(id);
            if (existingUser == null) return NotFound();

            if (_currentUserService.Role == "CompanyAdmin")
            {
                if (existingUser.CompanyId != _currentUserService.CompanyId) return Forbid();
                request.CompanyId = _currentUserService.CompanyId; // Force it
                if (request.Role == Injaz.Domain.Enums.UserRole.SuperAdmin) return Forbid();
            }

            var user = await _userService.UpdateUserAsync(id, request);
            return Ok(user);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(long id)
    {
        var existingUser = await _userService.GetUserByIdAsync(id);
        if (existingUser == null) return NotFound();

        if (_currentUserService.Role == "CompanyAdmin" && existingUser.CompanyId != _currentUserService.CompanyId)
            return Forbid();

        await _userService.DeleteUserAsync(id);
        return NoContent();
    }
}
