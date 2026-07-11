using Injaz.Domain.Enums;

namespace Injaz.Application.DTOs;

public class CompanyServiceDto
{
    public long Id { get; set; }
    public long CompanyId { get; set; }
    public string ServiceName { get; set; }
    public string Description { get; set; }
    public decimal Price { get; set; }
    public PriceType PriceType { get; set; } 
    public bool IsActive { get; set; }
}

public class CreateCompanyServiceDto
{
    public string ServiceName { get; set; }
    public string Description { get; set; }
    public decimal Price { get; set; }
    public PriceType PriceType { get; set; } 
    public bool IsActive { get; set; }
}

public class UpdateCompanyServiceDto
{
    public string ServiceName { get; set; }
    public string Description { get; set; }
    public decimal Price { get; set; }
    public PriceType PriceType { get; set; } 
    public bool IsActive { get; set; }
}
