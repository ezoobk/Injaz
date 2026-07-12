using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.DTOs;
using Injaz.Domain.Entities;
using Injaz.Domain.Enums;
using Injaz.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using Injaz.Api.Hubs;
using Injaz.Application.Services;
using Injaz.Application.Interfaces;

namespace Injaz.Api.Controllers;

[ApiController]
[Route("api/Public")]
public class PublicBookingController : ControllerBase
{
    private readonly InjazDbContext _dbContext;
    private readonly IOrderService _orderService;
    private readonly IHubContext<OrderHub> _hubContext;

    public PublicBookingController(InjazDbContext dbContext, IOrderService orderService, IHubContext<OrderHub> hubContext)
    {
        _dbContext = dbContext;
        _orderService = orderService;
        _hubContext = hubContext;
    }

    [HttpGet("tenant/{slug}")]
    public async Task<IActionResult> GetTenantBySlug(string slug)
    {
        var company = await _dbContext.Companies.FirstOrDefaultAsync(c => c.TenantSlug == slug && !c.IsDeleted && c.IsActive);
        if (company == null) return NotFound("Tenant not found.");

        var services = await _dbContext.CompanyServices
            .Where(s => s.CompanyId == company.Id && !s.IsDeleted && s.IsActive)
            .Select(s => new PublicServiceDto
            {
                ServiceId = s.Id,
                Name = s.ServiceName,
                BasePrice = s.Price,
                Description = s.Description
            }).ToListAsync();

        return Ok(new PublicTenantDto
        {
            CompanyName = company.Name,
            Slug = company.TenantSlug,
            LogoUrl = "", // Left blank as it's not mapped yet on the entity
            Services = services
        });
    }

    [HttpPost("order/{slug}")]
    public async Task<IActionResult> CreateOrder(string slug, [FromBody] CreatePublicOrderDto dto)
    {
        var company = await _dbContext.Companies.FirstOrDefaultAsync(c => c.TenantSlug == slug && !c.IsDeleted && c.IsActive);
        if (company == null) return NotFound("Tenant not found.");

        company.LastOrderSequence++;
        string orderCode = $"{company.TenantSlug.ToUpper()}-W-{company.LastOrderSequence:D4}";

        var order = new Order
        {
            CompanyId = company.Id,
            OrderCode = orderCode,
            Source = OrderSource.WebCustomer,
            CompanyOrderSequence = company.LastOrderSequence,
            CustomerName = dto.CustomerName,
            CustomerPhone = dto.CustomerPhone,
            CustomerAddress = dto.Address,
            Latitude = dto.Latitude,
            Longitude = dto.Longitude,
            CustomerAddressUrl = "",
            Note = "",
            ServiceStartsAt = dto.RequestedDate,
            ServiceEndsAt = dto.RequestedDate.AddHours(2),
            Status = OrderStatus.Pending,
            CreatedAt = DateTime.UtcNow,
            CityId = 1, // Defaulting CityId as required by domain
            OrderItems = new List<OrderItem>()
        };

        if (dto.RequestedDate < DateTime.Now.AddHours(1)) 
            throw new System.ComponentModel.DataAnnotations.ValidationException("Bookings must be made at least 1 hour in advance.");

        if (dto.RequestedDate.TimeOfDay < TimeSpan.FromHours(9) || dto.RequestedDate.TimeOfDay > TimeSpan.FromHours(17)) 
            throw new System.ComponentModel.DataAnnotations.ValidationException("Bookings are only allowed between 09:00 AM and 05:00 PM.");

        var selectedIds = dto.SelectedServices?.Select(s => s.ServiceId).ToList() ?? new List<long>();
        var services = await _dbContext.CompanyServices
            .Where(s => selectedIds.Contains(s.Id) && s.CompanyId == company.Id && s.IsActive && !s.IsDeleted)
            .ToListAsync();

        if (dto.SelectedServices != null && dto.SelectedServices.Any())
        {
            foreach (var selection in dto.SelectedServices)
            {
                var service = services.FirstOrDefault(s => s.Id == selection.ServiceId);
                if (service != null)
                {
                    order.OrderItems.Add(new OrderItem
                    {
                        CompanyId = company.Id,
                        CompanyServiceId = selection.ServiceId,
                        Quantity = selection.Quantity,
                        Price = service.Price
                    });
                }
            }
        }

        _dbContext.Orders.Add(order);
        await _dbContext.SaveChangesAsync();

        var orderDto = await _orderService.GetOrderByIdAsync(order.Id);
        if (orderDto != null)
        {
            await _hubContext.Clients.All.SendAsync("ReceiveNewOrder", orderDto);
        }

        return Ok(new { OrderCode = orderCode, Message = "Booking created successfully." });
    }
}
