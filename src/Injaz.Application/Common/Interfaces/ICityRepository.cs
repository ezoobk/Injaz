using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Domain.Entities;

namespace Injaz.Application.Common.Interfaces;

public interface ICityRepository
{
    Task<IEnumerable<City>> GetAllAsync();
    Task<City> AddAsync(City city);
}
