using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Application.DTOs;
using Injaz.Domain.Enums;

namespace Injaz.Application.Services;

public interface IOrderService
{
    Task<OrderDto> CreateOrderAsync(CreateOrderDto dto);
    Task<OrderDto> UpdateOrderStatusAsync(long orderId, OrderStatus newStatus, string? note = null, decimal? collectedAmount = null, DateTime? serviceStartsAt = null, DateTime? serviceEndsAt = null);
    Task<OrderDto?> GetOrderByIdAsync(long orderId);
    Task<PagedResult<OrderDto>> GetOrdersByCompanyIdAsync(long companyId, OrderQueryParameters queryParameters, DateTime? date = null);
    Task<PagedResult<OrderDto>> GetAllOrdersAsync(OrderQueryParameters queryParameters);
    Task<IEnumerable<OrderDto>> GetAvailableOrdersAsync();
    Task<IEnumerable<OrderDto>> GetOrdersByDriverIdAsync(long driverId);
    Task<OrderDto> AssignDriverAsync(long orderId, long driverId, decimal? deliveryFee = null, Injaz.Domain.Enums.DeliveryFeeStrategy? deliveryFeeStrategy = null);
    Task<OrderDto> AssignCrewAsync(long orderId, List<long> employeeIds, decimal deliveryFee, Injaz.Domain.Enums.DeliveryFeeStrategy deliveryFeeStrategy);
    Task<OrderDto> OverrideDeliveryAsync(long orderId, decimal deliveryFee, Injaz.Domain.Enums.DeliveryFeeStrategy deliveryFeeStrategy);
    Task<OrderDto> ForceEditFinancialsAsync(long orderId, decimal serviceFee, decimal deliveryFee);
}
