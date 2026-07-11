using System;
using System.Collections.Generic;

namespace Injaz.Application.DTOs;

public class PublicTenantDto
{
    public string CompanyName { get; set; }
    public string Slug { get; set; }
    public string LogoUrl { get; set; }
    public List<PublicServiceDto> Services { get; set; } = new();
}

public class PublicServiceDto
{
    public long ServiceId { get; set; }
    public string Name { get; set; }
    public decimal BasePrice { get; set; }
    public string Description { get; set; }
}

public class CreatePublicOrderDto
{
    public string CustomerName { get; set; }
    public string CustomerPhone { get; set; }
    public string Address { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public DateTime RequestedDate { get; set; }
    public List<ServiceSelectionDto> SelectedServices { get; set; } = new();
}

public class ServiceSelectionDto 
{ 
    public long ServiceId { get; set; } 
    public int Quantity { get; set; } = 1; 
}
