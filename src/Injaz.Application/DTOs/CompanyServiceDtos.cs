using Injaz.Domain.Enums;

namespace Injaz.Application.DTOs;

public class CompanyServiceDto
{
    public long Id { get; set; }
    public long CompanyId { get; set; }
    public required string ServiceName { get; set; }
    public required string Description { get; set; }
    public decimal Price { get; set; }
    public PriceType PriceType { get; set; } 
    public bool IsActive { get; set; }
}

public class CreateCompanyServiceDto
{
    public required string ServiceName { get; set; }
    public required string Description { get; set; }
    public decimal Price { get; set; }
    public PriceType PriceType { get; set; } 
    public bool IsActive { get; set; }
}

public class UpdateCompanyServiceDto
{
    public required string ServiceName { get; set; }
    public required string Description { get; set; }
    public decimal Price { get; set; }
    public PriceType PriceType { get; set; } 
    public bool IsActive { get; set; }
}
