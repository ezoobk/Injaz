using System;

namespace Injaz.Application.DTOs;

public class CreateOrderDto
{
    public string CustomerName { get; set; }
    public Injaz.Domain.Enums.OrderSource Source { get; set; } = Injaz.Domain.Enums.OrderSource.Manual;
    public string CustomerPhone { get; set; }
    public string CustomerAddress { get; set; }
    public string? CustomerAddressUrl { get; set; }
    public long CityId { get; set; }
    public long CompanyId { get; set; }
    public DateTime ServiceStartsAt { get; set; }
    public DateTime ServiceEndsAt { get; set; }
    public string? Note { get; set; }
    public System.Collections.Generic.List<OrderItemDto> Items { get; set; } = new();
}
