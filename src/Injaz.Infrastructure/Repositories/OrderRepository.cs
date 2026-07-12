using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Domain.Entities;
using Injaz.Domain.Enums;
using Injaz.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Injaz.Infrastructure.Repositories;

public class OrderRepository : IOrderRepository
{
    private readonly InjazDbContext _dbContext;

    public OrderRepository(InjazDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<Order?> GetByIdAsync(long id)
    {
        return await _dbContext.Orders
            .Include(o => o.OrderEmployees).ThenInclude(oe => oe.Employee)
            .Include(o => o.OrderItems).ThenInclude(oi => oi.CompanyService)
            .FirstOrDefaultAsync(o => o.Id == id);
    }

    public async Task<Order> AddAsync(Order order)
    {
        _dbContext.Orders.Add(order);
        await _dbContext.SaveChangesAsync();
        return order;
    }

    public async Task UpdateAsync(Order order)
    {
        _dbContext.Orders.Update(order);
        await _dbContext.SaveChangesAsync();
    }

    public async Task<(IEnumerable<Order> Items, int TotalCount)> GetByCompanyIdAsync(long companyId, Injaz.Application.DTOs.OrderQueryParameters queryParams, DateTime? date = null)
    {
        var query = _dbContext.Orders
            .Include(o => o.OrderEmployees).ThenInclude(oe => oe.Employee)
            .Include(o => o.OrderItems).ThenInclude(oi => oi.CompanyService)
            .Where(o => o.CompanyId == companyId);
        
        if (!string.IsNullOrWhiteSpace(queryParams.Status) && queryParams.Status != "All")
        {
            if (Enum.TryParse<OrderStatus>(queryParams.Status, true, out var parsedStatus))
            {
                query = query.Where(o => o.Status == parsedStatus);
            }
        }

        if (!string.IsNullOrEmpty(queryParams.SearchTerm))
        {
            query = query.Where(o => o.CustomerName.Contains(queryParams.SearchTerm) || o.OrderCode.Contains(queryParams.SearchTerm));
        }

        if (date.HasValue)
        {
            query = query.Where(o => o.ServiceStartsAt.Date == date.Value.Date);
        }

        var count = await query.CountAsync();
        var items = await query.OrderByDescending(o => o.CreatedAt)
                               .Skip((queryParams.PageNumber - 1) * queryParams.PageSize)
                               .Take(queryParams.PageSize)
                               .ToListAsync();

        return (items, count);
    }

    public async Task<(IEnumerable<Order> Items, int TotalCount)> GetAllAsync(Injaz.Application.DTOs.OrderQueryParameters queryParams)
    {
        var query = _dbContext.Orders
            .Include(o => o.OrderEmployees).ThenInclude(oe => oe.Employee)
            .Include(o => o.OrderItems).ThenInclude(oi => oi.CompanyService)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(queryParams.Status) && queryParams.Status != "All")
        {
            if (Enum.TryParse<OrderStatus>(queryParams.Status, true, out var parsedStatus))
            {
                query = query.Where(o => o.Status == parsedStatus);
            }
        }

        if (!string.IsNullOrEmpty(queryParams.SearchTerm))
        {
            query = query.Where(o => o.CustomerName.Contains(queryParams.SearchTerm) || o.OrderCode.Contains(queryParams.SearchTerm));
        }

        var count = await query.CountAsync();
        var items = await query.OrderByDescending(o => o.CreatedAt)
                               .Skip((queryParams.PageNumber - 1) * queryParams.PageSize)
                               .Take(queryParams.PageSize)
                               .ToListAsync();

        return (items, count);
    }

    public async Task<IEnumerable<Order>> GetAvailableForDriversAsync()
    {
        return await _dbContext.Orders
            .Include(o => o.OrderItems).ThenInclude(oi => oi.CompanyService)
            .Where(o => o.DriverId == null && (o.Status == OrderStatus.Pending || o.Status == OrderStatus.Confirmed))
            .ToListAsync();
    }

    public async Task<IEnumerable<Order>> GetByDriverIdAsync(long driverId)
    {
        return await _dbContext.Orders
            .Include(o => o.OrderEmployees).ThenInclude(oe => oe.Employee)
            .Include(o => o.OrderItems).ThenInclude(oi => oi.CompanyService)
            .Where(o => o.DriverId == driverId)
            .ToListAsync();
    }

    public async Task AssignDriverAsync(long orderId, long driverId)
    {
        var order = await _dbContext.Orders.FirstOrDefaultAsync(o => o.Id == orderId);
        if (order != null)
        {
            order.DriverId = driverId;
            if (order.Status == OrderStatus.Pending) order.Status = OrderStatus.Confirmed;
            await _dbContext.SaveChangesAsync();
        }
    }

    public async Task AssignCrewAsync(long orderId, List<long> employeeIds, long companyId)
    {
        var order = await _dbContext.Orders.Include(o => o.OrderEmployees).FirstOrDefaultAsync(o => o.Id == orderId);
        if (order != null)
        {
            var overlappingOrders = await _dbContext.Orders
                .Include(o => o.OrderEmployees)
                .Where(o => o.Id != orderId && o.Status != OrderStatus.Canceled && o.Status != OrderStatus.Completed)
                .Where(o => o.ServiceStartsAt < order.ServiceEndsAt && o.ServiceEndsAt > order.ServiceStartsAt)
                .Where(o => o.OrderEmployees.Any(oe => employeeIds.Contains(oe.EmployeeId)))
                .ToListAsync();

            if (overlappingOrders.Any())
            {
                throw new Exception("The crew member is already assigned for another job.");
            }

            var existingAssignments = order.OrderEmployees.ToList();
            _dbContext.OrderEmployees.RemoveRange(existingAssignments);
            order.OrderEmployees.Clear();
            
            foreach(var empId in employeeIds)
            {
                order.OrderEmployees.Add(new OrderEmployee { OrderId = orderId, EmployeeId = empId, CompanyId = companyId });
            }

            if (employeeIds.Count == 0 && order.DriverId == null && order.Status == OrderStatus.Confirmed)
            {
                order.Status = OrderStatus.Pending;
            }

            await _dbContext.SaveChangesAsync();
        }
    }
}
