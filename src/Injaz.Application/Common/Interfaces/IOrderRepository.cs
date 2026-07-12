using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Domain.Entities;
using Injaz.Domain.Enums;

namespace Injaz.Application.Common.Interfaces;

public interface IOrderRepository
{
    Task<Order?> GetByIdAsync(long id);
    Task<Order> AddAsync(Order order);
    Task UpdateAsync(Order order);
    Task<(IEnumerable<Order> Items, int TotalCount)> GetByCompanyIdAsync(long companyId, Injaz.Application.DTOs.OrderQueryParameters queryParams, DateTime? date = null);
    Task<(IEnumerable<Order> Items, int TotalCount)> GetAllAsync(Injaz.Application.DTOs.OrderQueryParameters queryParams);
    Task<IEnumerable<Order>> GetAvailableForDriversAsync();
    Task<IEnumerable<Order>> GetByDriverIdAsync(long driverId);
    Task AssignDriverAsync(long orderId, long driverId);
    Task AssignCrewAsync(long orderId, List<long> employeeIds, long companyId);
}
