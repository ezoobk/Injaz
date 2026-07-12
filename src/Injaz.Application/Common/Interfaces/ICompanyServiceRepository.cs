using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Domain.Entities;

namespace Injaz.Application.Common.Interfaces;

public interface ICompanyServiceRepository
{
    Task<CompanyService?> GetByIdAsync(long id);
    Task<IEnumerable<CompanyService>> GetByCompanyIdAsync(long companyId);
    Task<CompanyService> AddAsync(CompanyService companyService);
    Task UpdateAsync(CompanyService companyService);
    Task DeleteAsync(CompanyService companyService);
}
