using System;

namespace Injaz.Application.DTOs;

public class OrderItemDto
{
    public long Id { get; set; }
    public long CompanyServiceId { get; set; }
    public string? ServiceName { get; set; }
    public int Quantity { get; set; }
    public decimal Price { get; set; }
}
