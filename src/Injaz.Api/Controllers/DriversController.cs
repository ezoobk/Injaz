using System.Threading.Tasks;
using System.Linq;
using Microsoft.EntityFrameworkCore;
using Injaz.Application.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Application.Services;
using Injaz.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Injaz.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin")]
public class DriversController : ControllerBase
{
    private readonly IDriverService _service;
    private readonly ICurrentUserService _currentUserService;
    private readonly InjazDbContext _dbContext;

    public DriversController(IDriverService service, ICurrentUserService currentUserService, InjazDbContext dbContext)
    {
        _service = service;
        _currentUserService = currentUserService;
        _dbContext = dbContext;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateDriverDto dto)
    {
        try 
        {
            var result = await _service.CreateAsync(dto);
            return Ok(result);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string? searchTerm = null)
    {
        var query = from d in _dbContext.Drivers
                    join u in _dbContext.Users on d.UserId equals u.Id
                    select new { Driver = d, User = u };

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            var term = searchTerm.ToLower();
            query = query.Where(q => 
                q.User.FullName.ToLower().Contains(term) ||
                q.Driver.CarType.ToLower().Contains(term) ||
                q.Driver.CarPlate.ToLower().Contains(term));
        }

        var totalCount = await query.CountAsync();
        
        var results = await query
            .OrderByDescending(q => q.Driver.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(q => new DriverDto 
            {
                Id = q.Driver.Id,
                DriverCode = q.Driver.DriverCode,
                UserId = q.Driver.UserId,
                CarPlate = q.Driver.CarPlate,
                CarType = q.Driver.CarType,
                NumberOfPassengers = q.Driver.NumberOfPassengers,
                StartedAt = q.Driver.StartedAt,
                IsActive = q.Driver.IsActive
            })
            .ToListAsync();

        return Ok(new PagedResult<DriverDto> 
        {
            Items = results,
            TotalCount = totalCount,
            TotalPages = (int)System.Math.Ceiling(totalCount / (double)pageSize),
            CurrentPage = page
        });
    }

    [HttpGet("lookup")]
    public async Task<IActionResult> GetLookup()
    {
        var results = await _dbContext.Drivers
            .Where(d => d.IsActive)
            .Select(d => new DriverDto 
            {
                Id = d.Id,
                DriverCode = d.DriverCode,
                UserId = d.UserId,
                CarPlate = d.CarPlate,
                CarType = d.CarType,
                NumberOfPassengers = d.NumberOfPassengers,
                StartedAt = d.StartedAt,
                IsActive = d.IsActive
            })
            .ToListAsync();
        return Ok(results);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(long id, [FromBody] UpdateDriverDto dto)
    {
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
    public async Task<IActionResult> Delete(long id)
    {
        await _service.DeleteAsync(id);
        return NoContent();
    }
}
