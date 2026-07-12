using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Domain.Entities;
using Injaz.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Injaz.Infrastructure.Repositories;

public class EmployeeRepository : IEmployeeRepository
{
    private readonly InjazDbContext _dbContext;

    public EmployeeRepository(InjazDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<Employee?> GetByIdAsync(long id)
    {
        return await _dbContext.Employees.FindAsync(id);
    }

    public async Task<IEnumerable<Employee>> GetByCompanyIdAsync(long companyId)
    {
        return await _dbContext.Employees
            .Where(e => e.CompanyId == companyId)
            .ToListAsync();
    }

    public async Task<Employee> AddAsync(Employee employee)
    {
        _dbContext.Employees.Add(employee);
        await _dbContext.SaveChangesAsync();
        return employee;
    }

    public async Task UpdateAsync(Employee employee)
    {
        _dbContext.Employees.Update(employee);
        await _dbContext.SaveChangesAsync();
    }

    public async Task DeleteAsync(Employee employee)
    {
        _dbContext.Employees.Remove(employee);
        await _dbContext.SaveChangesAsync();
    }
}
