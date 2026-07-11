using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Application.Services;
using Injaz.Domain.Enums;
using Injaz.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Injaz.Api.Hubs;

namespace Injaz.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;
    private readonly IOrderFinancialInfoService _financialService;
    private readonly InjazDbContext _dbContext;
    private readonly ICurrentUserService _currentUserService;
    private readonly IHubContext<OrderHub> _hubContext;

    public OrdersController(
        IOrderService orderService, 
        IOrderFinancialInfoService financialService, 
        InjazDbContext dbContext,
        ICurrentUserService currentUserService,
        IHubContext<OrderHub> hubContext)
    {
        _orderService = orderService;
        _financialService = financialService;
        _dbContext = dbContext;
        _currentUserService = currentUserService;
        _hubContext = hubContext;
    }

    [HttpPost]
    [AllowAnonymous]
    public async Task<IActionResult> CreateOrder([FromBody] CreateOrderDto dto)
    {
        var order = await _orderService.CreateOrderAsync(dto);
        await _hubContext.Clients.All.SendAsync("ReceiveNewOrder", order);
        return Ok(order);
    }

    [HttpGet]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetAllOrders([FromQuery] OrderQueryParameters queryParameters)
    {
        var orders = await _orderService.GetAllOrdersAsync(queryParameters);
        return Ok(orders);
    }

    [HttpGet("available")]
    [Authorize(Roles = "Driver")]
    public async Task<IActionResult> GetAvailableOrders()
    {
        var orders = await _orderService.GetAvailableOrdersAsync();
        return Ok(orders);
    }

    [HttpGet("driver/{driverId}")]
    [Authorize(Roles = "Driver")]
    public async Task<IActionResult> GetDriverOrders(long driverId)
    {
        var driver = await _dbContext.Drivers.FindAsync(driverId);
        if (driver == null) return NotFound();

        var userId = _currentUserService.UserId;
        if (userId == null || driver.UserId != userId.Value) return Forbid();

        var orders = await _orderService.GetOrdersByDriverIdAsync(driverId);
        return Ok(orders);
    }

    [HttpGet("{id}")]
    [Authorize(Roles = "SuperAdmin, CompanyAdmin, CompanyUser, Driver")]
    public async Task<IActionResult> GetOrder(long id)
    {
        var order = await _orderService.GetOrderByIdAsync(id);
        if (order == null) return NotFound();

        if (_currentUserService.Role == "Driver")
        {
            var userId = _currentUserService.UserId;
            var myDriver = _dbContext.Drivers.FirstOrDefault(d => d.UserId == userId);
            var dbOrder = await _dbContext.Orders.FindAsync(id);
            if (myDriver == null || dbOrder.DriverId != myDriver.Id) return Forbid();
        }
        else if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != order.CompanyId) return Forbid();

        return Ok(order);
    }

    [HttpGet("company/{companyId}")]
    [Authorize(Roles = "CompanyAdmin, CompanyUser")]
    public async Task<IActionResult> GetOrdersByCompany(long companyId, [FromQuery] OrderQueryParameters queryParameters, [FromQuery] DateTime? date)
    {
        if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != companyId) return Forbid();

        var orders = await _orderService.GetOrdersByCompanyIdAsync(companyId, queryParameters, date);
        return Ok(orders);
    }

    [HttpPatch("{id}/status")]
    [Authorize(Roles = "SuperAdmin, CompanyAdmin, CompanyUser, Driver")]
    public async Task<IActionResult> UpdateOrderStatus(long id, [FromQuery] string? note, [FromBody] UpdateOrderStatusDto dto)
    {
        var order = await _orderService.GetOrderByIdAsync(id);
        if (order == null) return NotFound();

        if (_currentUserService.Role == "Driver")
        {
            var userId = _currentUserService.UserId;
            var myDriver = _dbContext.Drivers.FirstOrDefault(d => d.UserId == userId);
            var dbOrder = await _dbContext.Orders.FindAsync(id);
            if (myDriver == null || dbOrder.DriverId != myDriver.Id) return Forbid();
        }
        else if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != order.CompanyId) return Forbid();

        try
        {
            var updatedOrder = await _orderService.UpdateOrderStatusAsync(id, dto.Status, note, dto.CollectedAmount);
            await _hubContext.Clients.All.SendAsync("OrderUpdated", updatedOrder);
            return Ok(updatedOrder);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpPost("{id}/assign-crew")]
    [Authorize(Roles = "CompanyAdmin, CompanyUser")]
    public async Task<IActionResult> AssignCrew(long id, [FromBody] AssignOrderDto dto)
    {
        var order = await _orderService.GetOrderByIdAsync(id);
        if (order == null) return NotFound();

        if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != order.CompanyId) return Forbid();

        try
        {
            var updatedOrder = await _orderService.AssignCrewAsync(id, dto.EmployeeIds, dto.DeliveryFee, dto.DeliveryFeeStrategy);
            await _hubContext.Clients.All.SendAsync("OrderUpdated", updatedOrder);
            return Ok(updatedOrder);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpPatch("{id}/override-delivery")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> OverrideDelivery(long id, [FromBody] OverrideDeliveryDto dto)
    {
        try
        {
            var updatedOrder = await _orderService.OverrideDeliveryAsync(id, dto.DeliveryFee, dto.DeliveryFeeStrategy);
            await _hubContext.Clients.All.SendAsync("OrderUpdated", updatedOrder);
            return Ok(updatedOrder);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpPatch("{id}/force-edit-financials")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> ForceEditFinancials(long id, [FromBody] ForceEditFinancialsDto dto)
    {
        try
        {
            var updatedOrder = await _orderService.ForceEditFinancialsAsync(id, dto.ServiceFee, dto.DeliveryFee);
            await _hubContext.Clients.All.SendAsync("OrderUpdated", updatedOrder);
            return Ok(updatedOrder);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpPost("{id}/assign-driver")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> AssignDriver(long id, [FromBody] AssignDriverDto dto)
    {
        var order = await _orderService.GetOrderByIdAsync(id);
        if (order == null) return NotFound();

        try
        {
            var updatedOrder = await _orderService.AssignDriverAsync(id, dto.DriverId, dto.DeliveryFee, dto.DeliveryFeeStrategy);
            await _hubContext.Clients.All.SendAsync("OrderUpdated", updatedOrder);
            return Ok(updatedOrder);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpPost("{id}/financials")]
    [Authorize(Roles = "CompanyAdmin")]
    public async Task<IActionResult> CreateFinancials(long id, [FromQuery] long companyId, [FromBody] CreateOrderFinancialInfoDto dto)
    {
        if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != companyId) return Forbid();

        var order = await _orderService.GetOrderByIdAsync(id);
        if (order == null || order.CompanyId != companyId) return BadRequest(new { Message = "Order does not belong to this company." });

        try
        {
            var info = await _financialService.CreateAsync(id, companyId, dto);
            return Ok(info);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpGet("{id}/financials")]
    [Authorize(Roles = "SuperAdmin, CompanyAdmin, Driver")]
    public async Task<IActionResult> GetFinancials(long id)
    {
        var order = await _orderService.GetOrderByIdAsync(id);
        if (order == null) return NotFound();

        if (_currentUserService.Role == "Driver")
        {
            var userId = _currentUserService.UserId;
            var myDriver = _dbContext.Drivers.FirstOrDefault(d => d.UserId == userId);
            var dbOrder = await _dbContext.Orders.FindAsync(id);
            if (myDriver == null || dbOrder.DriverId != myDriver.Id) return Forbid();
        }
        else if (_currentUserService.Role != "SuperAdmin" && _currentUserService.CompanyId != order.CompanyId) return Forbid();

        var info = await _financialService.GetByOrderIdAsync(id);
        if (info == null) return NotFound();
        return Ok(info);
    }
}
