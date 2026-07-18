using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Domain.Entities;
using Injaz.Domain.Enums;

namespace Injaz.Application.Services;

public class OrderService : IOrderService
{
    private readonly IOrderRepository _orderRepository;
    private readonly ICompanyRepository _companyRepository;
    private readonly IOrderFinancialInfoRepository _financialInfoRepository;

    public OrderService(IOrderRepository orderRepository, ICompanyRepository companyRepository, IOrderFinancialInfoRepository financialInfoRepository)
    {
        _orderRepository = orderRepository;
        _companyRepository = companyRepository;
        _financialInfoRepository = financialInfoRepository;
    }

    public async Task<OrderDto> CreateOrderAsync(CreateOrderDto dto)
    {
        var company = await _companyRepository.GetByIdAsync(dto.CompanyId);
        if (company == null) throw new Exception("Company not found.");

        company.LastOrderSequence += 1;
        await _companyRepository.UpdateAsync(company);

        string sourceIndicator = dto.Source == OrderSource.Manual ? "M" : "W";
        string slug = company.TenantSlug?.ToUpper() ?? "ORD";
        string orderCode = $"{slug}-{sourceIndicator}-{company.LastOrderSequence:D4}";

        var order = new Order
        {
            OrderCode = orderCode,
            Source = dto.Source,
            CompanyOrderSequence = company.LastOrderSequence,
            CustomerName = dto.CustomerName ?? string.Empty,
            CustomerPhone = dto.CustomerPhone ?? string.Empty,
            CustomerAddress = dto.CustomerAddress ?? string.Empty,
            CustomerAddressUrl = dto.CustomerAddressUrl ?? string.Empty,
            CityId = dto.CityId,
            CompanyId = dto.CompanyId,
            ServiceStartsAt = dto.ServiceStartsAt,
            ServiceEndsAt = dto.ServiceEndsAt,
            Note = dto.Note ?? string.Empty,
            Status = OrderStatus.Pending,
            OrderItems = dto.Items.Select(i => new OrderItem 
            {
                CompanyId = dto.CompanyId,
                CompanyServiceId = i.CompanyServiceId,
                Quantity = i.Quantity,
                Price = i.Price
            }).ToList()
        };

        var createdOrder = await _orderRepository.AddAsync(order);
        return MapToDto(createdOrder);
    }

    public async Task<OrderDto> UpdateOrderStatusAsync(long orderId, OrderStatus newStatus, string? note = null, decimal? collectedAmount = null, DateTime? serviceStartsAt = null, DateTime? serviceEndsAt = null)
    {
        var order = await _orderRepository.GetByIdAsync(orderId);
        if (order == null) throw new Exception($"Order with ID {orderId} not found.");

        if (newStatus == OrderStatus.InProgress && (order.OrderEmployees == null || !order.OrderEmployees.Any()))
        {
            throw new Exception("Cannot start the job. The order must have an assigned crew.");
        }

        order.Status = newStatus;
        if (!string.IsNullOrEmpty(note))
        {
            order.Note = string.IsNullOrEmpty(order.Note) ? $"Cancellation Reason: {note}" : $"{order.Note}\nCancellation Reason: {note}";
        }

        if (serviceStartsAt.HasValue) order.ServiceStartsAt = serviceStartsAt.Value;
        if (serviceEndsAt.HasValue) order.ServiceEndsAt = serviceEndsAt.Value;

        await _orderRepository.UpdateAsync(order);

        if (newStatus == OrderStatus.Completed)
        {
            await UpsertOrderFinancialsAsync(order, null, null, collectedAmount);
        }

        return MapToDto(order);
    }

    public async Task<OrderDto?> GetOrderByIdAsync(long orderId)
    {
        var order = await _orderRepository.GetByIdAsync(orderId);
        return order == null ? null : MapToDto(order);
    }

    public async Task<PagedResult<OrderDto>> GetOrdersByCompanyIdAsync(long companyId, OrderQueryParameters queryParameters, DateTime? date = null)
    {
        var (items, count) = await _orderRepository.GetByCompanyIdAsync(companyId, queryParameters, date);
        return new PagedResult<OrderDto>
        {
            Items = items.Select(MapToDto),
            TotalCount = count,
            CurrentPage = queryParameters.PageNumber,
            TotalPages = (int)Math.Ceiling(count / (double)queryParameters.PageSize)
        };
    }

    public async Task<PagedResult<OrderDto>> GetAllOrdersAsync(OrderQueryParameters queryParameters)
    {
        var (items, count) = await _orderRepository.GetAllAsync(queryParameters);
        return new PagedResult<OrderDto>
        {
            Items = items.Select(MapToDto),
            TotalCount = count,
            CurrentPage = queryParameters.PageNumber,
            TotalPages = (int)Math.Ceiling(count / (double)queryParameters.PageSize)
        };
    }

    public async Task<IEnumerable<OrderDto>> GetAvailableOrdersAsync()
    {
        var orders = await _orderRepository.GetAvailableForDriversAsync();
        return orders.Select(MapToDto);
    }

    public async Task<IEnumerable<OrderDto>> GetOrdersByDriverIdAsync(long driverId)
    {
        var orders = await _orderRepository.GetByDriverIdAsync(driverId);
        return orders.Select(MapToDto);
    }

    public async Task<OrderDto> AssignDriverAsync(long orderId, long driverId, decimal? deliveryFee = null, DeliveryFeeStrategy? deliveryFeeStrategy = null)
    {
        await _orderRepository.AssignDriverAsync(orderId, driverId);
        var updatedOrder = await _orderRepository.GetByIdAsync(orderId);
        
        if (updatedOrder != null && (deliveryFee.HasValue || deliveryFeeStrategy.HasValue))
        {
            if (deliveryFee.HasValue) updatedOrder.DeliveryFee = deliveryFee.Value;
            if (deliveryFeeStrategy.HasValue) updatedOrder.DeliveryFeeStrategy = deliveryFeeStrategy.Value;
            await _orderRepository.UpdateAsync(updatedOrder);
        }
        
        return updatedOrder == null ? throw new Exception("Order not found") : MapToDto(updatedOrder);
    }

    public async Task<OrderDto> AssignCrewAsync(long orderId, List<long> employeeIds, decimal deliveryFee, DeliveryFeeStrategy deliveryFeeStrategy)
    {
        var order = await _orderRepository.GetByIdAsync(orderId);
        if (order == null) throw new Exception("Order not found");
        
        order.DeliveryFee = deliveryFee;
        order.DeliveryFeeStrategy = deliveryFeeStrategy;
        await _orderRepository.UpdateAsync(order);
        
        await _orderRepository.AssignCrewAsync(orderId, employeeIds, order.CompanyId);
        var updatedOrder = await _orderRepository.GetByIdAsync(orderId);
        return updatedOrder == null ? throw new Exception("Order not found") : MapToDto(updatedOrder);
    }

    public async Task<OrderDto> OverrideDeliveryAsync(long orderId, decimal deliveryFee, DeliveryFeeStrategy deliveryFeeStrategy)
    {
        var order = await _orderRepository.GetByIdAsync(orderId);
        if (order == null) throw new Exception("Order not found");

        if (order.Status == OrderStatus.Completed)
        {
            throw new Exception("Cannot override delivery rules on a completed order.");
        }

        order.DeliveryFee = deliveryFee;
        order.DeliveryFeeStrategy = deliveryFeeStrategy;
        await _orderRepository.UpdateAsync(order);
        
        return MapToDto(order);
    }

    public async Task<OrderDto> ForceEditFinancialsAsync(long orderId, decimal serviceFee, decimal deliveryFee)
    {
        var order = await _orderRepository.GetByIdAsync(orderId);
        if (order == null) throw new Exception("Order not found");
        
        await UpsertOrderFinancialsAsync(order, serviceFee, deliveryFee, null);
        
        return MapToDto(order);
    }

    private async Task UpsertOrderFinancialsAsync(Order order, decimal? overrideServiceFee = null, decimal? overrideDeliveryFee = null, decimal? collectedAmount = null)
    {
        var existingFinancials = await _financialInfoRepository.GetAllByOrderIdAsync(order.Id);
        var existingRecord = existingFinancials.FirstOrDefault();

        var company = await _companyRepository.GetByIdAsync(order.CompanyId);
        if (company == null) return;

        decimal serviceFee = overrideServiceFee ?? (order.OrderItems?.Sum(i => i.Price * i.Quantity) ?? 0);
        decimal deliveryFee = overrideDeliveryFee ?? order.DeliveryFee;
        decimal expectedTotal = serviceFee;
        
        if (order.DeliveryFeeStrategy == DeliveryFeeStrategy.AddedToServicePrice)
        {
            expectedTotal += deliveryFee;
        }
        
        decimal commission = 0;
        if (company.CommissionType == CommissionType.FixedAmount)
        {
            commission = company.CommissionValue;
        }
        else if (company.CommissionType == CommissionType.Percentage)
        {
            commission = serviceFee * (company.CommissionValue / 100m);
        }
        
        bool customerPaid = collectedAmount.HasValue 
            ? collectedAmount.Value >= expectedTotal 
            : (existingRecord != null && existingRecord.CollectedAmount.HasValue && existingRecord.CollectedAmount.Value >= expectedTotal);

        if (existingRecord != null)
        {
            existingRecord.ServiceFee = serviceFee;
            existingRecord.DeliveryFee = deliveryFee;
            existingRecord.Commission = commission;
            if (collectedAmount.HasValue)
            {
                existingRecord.CollectedAmount = collectedAmount;
            }
            existingRecord.CustomerPaid = customerPaid;
            // The IsCompanyPaid and IsDriverPaid statuses must remain unchanged
            
            await _financialInfoRepository.UpdateAsync(existingRecord);
        }
        else
        {
            var financialInfo = new OrderFinancialInfo
            {
                OrderId = order.Id,
                CompanyId = order.CompanyId,
                ServiceFee = serviceFee,
                DeliveryFee = deliveryFee,
                Commission = commission,
                CollectedAmount = collectedAmount,
                CustomerPaid = customerPaid,
                IsCompanyPaid = false,
                IsDriverPaid = false,
                PaymentMethod = PaymentMethod.Cash
            };
            
            await _financialInfoRepository.AddAsync(financialInfo);
        }
    }

    private OrderDto MapToDto(Order order)
    {
        return new OrderDto
        {
            Id = order.Id,
            OrderCode = order.OrderCode,
            Source = order.Source,
            CustomerName = order.CustomerName,
            CustomerPhone = order.CustomerPhone,
            CustomerAddress = order.CustomerAddress,
            CustomerAddressUrl = order.CustomerAddressUrl,
            Latitude = order.Latitude,
            Longitude = order.Longitude,
            CityId = order.CityId,
            CompanyId = order.CompanyId,
            DriverId = order.DriverId,
            EmployeeIds = order.OrderEmployees?.Select(oe => oe.EmployeeId).ToList() ?? new List<long>(),
            Crew = order.OrderEmployees?.Where(oe => oe.Employee != null).Select(oe => new OrderCrewDto
            {
                EmployeeId = oe.EmployeeId,
                Name = $"{oe.Employee.FirstName} {oe.Employee.LastName}",
                PhoneNumber = oe.Employee.PhoneNumber,
                EmployeeAddressUrl = oe.Employee.EmployeeAddressUrl
            }).ToList() ?? new List<OrderCrewDto>(),
            Status = order.Status,
            ServiceStartsAt = order.ServiceStartsAt,
            ServiceEndsAt = order.ServiceEndsAt,
            CreatedAt = order.CreatedAt,
            Note = order.Note,
            DeliveryFee = order.DeliveryFee,
            DeliveryFeeStrategy = order.DeliveryFeeStrategy,
            TotalAmount = order.OrderItems?.Sum(i => i.Price * i.Quantity) ?? 0,
            Items = order.OrderItems?.Select(oi => new OrderItemDto
            {
                Id = oi.Id,
                CompanyServiceId = oi.CompanyServiceId,
                ServiceName = oi.CompanyService?.ServiceName ?? "Service",
                Quantity = oi.Quantity,
                Price = oi.Price
            }).ToList() ?? new List<OrderItemDto>()
        };
    }
}
