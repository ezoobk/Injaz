using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Application.DTOs;

namespace Injaz.Application.Services;

public interface ICompanyServicesService
{
    Task<CompanyServiceDto?> GetByIdAsync(long id);
    Task<IEnumerable<CompanyServiceDto>> GetByCompanyIdAsync(long companyId);
    Task<CompanyServiceDto> CreateAsync(long companyId, CreateCompanyServiceDto dto);
    Task<CompanyServiceDto> UpdateAsync(long id, UpdateCompanyServiceDto dto);
    Task DeleteAsync(long id);
}

public class CompanyServicesService : ICompanyServicesService
{
    private readonly ICompanyServiceRepository _repository;

    public CompanyServicesService(ICompanyServiceRepository repository)
    {
        _repository = repository;
    }

    public async Task<CompanyServiceDto?> GetByIdAsync(long id)
    {
        var service = await _repository.GetByIdAsync(id);
        return service == null ? null : MapToDto(service);
    }

    public async Task<IEnumerable<CompanyServiceDto>> GetByCompanyIdAsync(long companyId)
    {
        var services = await _repository.GetByCompanyIdAsync(companyId);
        return services.Select(MapToDto);
    }

    public async Task<CompanyServiceDto> CreateAsync(long companyId, CreateCompanyServiceDto dto)
    {
        var service = new Injaz.Domain.Entities.CompanyService
        {
            CompanyId = companyId,
            ServiceName = dto.ServiceName,
            Description = dto.Description,
            Price = dto.Price,
            PriceType = dto.PriceType,
            IsActive = dto.IsActive
        };
        var created = await _repository.AddAsync(service);
        return MapToDto(created);
    }

    public async Task<CompanyServiceDto> UpdateAsync(long id, UpdateCompanyServiceDto dto)
    {
        var service = await _repository.GetByIdAsync(id);
        if (service == null) throw new Exception("Service not found");

        service.ServiceName = dto.ServiceName;
        service.Description = dto.Description;
        service.Price = dto.Price;
        service.PriceType = dto.PriceType;
        service.IsActive = dto.IsActive;

        await _repository.UpdateAsync(service);
        return MapToDto(service);
    }

    public async Task DeleteAsync(long id)
    {
        var service = await _repository.GetByIdAsync(id);
        if (service != null)
        {
            await _repository.DeleteAsync(service);
        }
    }

    private CompanyServiceDto MapToDto(Injaz.Domain.Entities.CompanyService service)
    {
        return new CompanyServiceDto
        {
            Id = service.Id,
            CompanyId = service.CompanyId,
            ServiceName = service.ServiceName,
            Description = service.Description,
            Price = service.Price,
            PriceType = service.PriceType,
            IsActive = service.IsActive
        };
    }
}
