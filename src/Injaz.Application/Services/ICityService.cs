using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Application.DTOs;

namespace Injaz.Application.Services;

public interface ICityService
{
    Task<IEnumerable<CityDto>> GetAllCitiesAsync();
    Task<CityDto> CreateCityAsync(CreateCityDto dto);
}
