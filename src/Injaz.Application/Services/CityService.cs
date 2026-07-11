using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Domain.Entities;

namespace Injaz.Application.Services;

public class CityService : ICityService
{
    private readonly ICityRepository _cityRepository;

    public CityService(ICityRepository cityRepository)
    {
        _cityRepository = cityRepository;
    }

    public async Task<IEnumerable<CityDto>> GetAllCitiesAsync()
    {
        var cities = await _cityRepository.GetAllAsync();
        return cities.Select(c => new CityDto { Id = c.Id, Name = c.Name });
    }

    public async Task<CityDto> CreateCityAsync(CreateCityDto dto)
    {
        var city = new City { Name = dto.Name };
        var created = await _cityRepository.AddAsync(city);
        return new CityDto { Id = created.Id, Name = created.Name };
    }
}
