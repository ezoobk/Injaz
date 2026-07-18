using System;
using System.Collections.Generic;

namespace Injaz.Application.DTOs;

public class PublicTenantDto
{
    public required string CompanyName { get; set; }
    public required string Slug { get; set; }
    public required string LogoUrl { get; set; }
    public List<PublicServiceDto> Services { get; set; } = new();
}

public class PublicServiceDto
{
    public long ServiceId { get; set; }
    public required string Name { get; set; }
    public decimal BasePrice { get; set; }
    public required string Description { get; set; }
    public bool IsCustomTime { get; set; }
}

public class CreatePublicOrderDto
{
    public required string CustomerName { get; set; }
    public required string CustomerPhone { get; set; }
    public required string Address { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public DateTime RequestedDate { get; set; }
    public List<ServiceSelectionDto> SelectedServices { get; set; } = new();
    public string Note { get; set; } = "";
}

public class ServiceSelectionDto 
{ 
    public long ServiceId { get; set; } 
    public int Quantity { get; set; } = 1; 
}
