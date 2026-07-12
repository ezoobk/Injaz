using System.Threading.Tasks;
using System.Collections.Generic;
using Injaz.Domain.Entities;

namespace Injaz.Application.Common.Interfaces;

public interface ICompanyRepository
{
    Task<Company?> GetByIdAsync(long id);
    Task<Company?> GetBySlugAsync(string slug);
    Task<IEnumerable<Company>> GetAllAsync();
    Task<Company> AddAsync(Company company);
    Task UpdateAsync(Company company);
}
