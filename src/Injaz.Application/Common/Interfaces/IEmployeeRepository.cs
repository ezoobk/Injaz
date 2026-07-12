using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Domain.Entities;

namespace Injaz.Application.Common.Interfaces;

public interface IEmployeeRepository
{
    Task<Employee?> GetByIdAsync(long id);
    Task<IEnumerable<Employee>> GetByCompanyIdAsync(long companyId);
    Task<Employee> AddAsync(Employee employee);
    Task UpdateAsync(Employee employee);
    Task DeleteAsync(Employee employee);
}
