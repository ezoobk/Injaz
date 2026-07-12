using System;
using Injaz.Domain.Enums;

namespace Injaz.Application.DTOs;

public class OrderDto
{
    public long Id { get; set; }
    public required string OrderCode { get; set; }
    public Injaz.Domain.Enums.OrderSource Source { get; set; }
    public required string CustomerName { get; set; }
    public required string CustomerPhone { get; set; }
    public required string CustomerAddress { get; set; }
    public required string CustomerAddressUrl { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public long CityId { get; set; }
    public long CompanyId { get; set; }
    public long? DriverId { get; set; }
    public System.Collections.Generic.List<long> EmployeeIds { get; set; } = new System.Collections.Generic.List<long>();
    public System.Collections.Generic.List<OrderCrewDto> Crew { get; set; } = new System.Collections.Generic.List<OrderCrewDto>();
    public OrderStatus Status { get; set; }
    public DateTime ServiceStartsAt { get; set; }
    public DateTime ServiceEndsAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public required string Note { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal DeliveryFee { get; set; }
    public Injaz.Domain.Enums.DeliveryFeeStrategy DeliveryFeeStrategy { get; set; }
    public System.Collections.Generic.List<OrderItemDto> Items { get; set; } = new System.Collections.Generic.List<OrderItemDto>();
}
