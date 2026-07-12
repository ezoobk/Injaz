using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Domain.Entities;

namespace Injaz.Application.Common.Interfaces;

public interface IDriverRepository
{
    Task<Driver?> GetByIdAsync(long id);
    Task<IEnumerable<Driver>> GetAllAsync();
    Task<Driver> AddAsync(Driver driver);
    Task UpdateAsync(Driver driver);
    Task DeleteAsync(Driver driver);
}
