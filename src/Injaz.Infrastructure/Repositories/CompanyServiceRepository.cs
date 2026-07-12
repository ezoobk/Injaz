using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Domain.Entities;
using Injaz.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Injaz.Infrastructure.Repositories;

public class CompanyServiceRepository : ICompanyServiceRepository
{
    private readonly InjazDbContext _dbContext;

    public CompanyServiceRepository(InjazDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<CompanyService?> GetByIdAsync(long id)
    {
        return await _dbContext.CompanyServices.FindAsync(id);
    }

    public async Task<IEnumerable<CompanyService>> GetByCompanyIdAsync(long companyId)
    {
        return await _dbContext.CompanyServices
            .Where(cs => cs.CompanyId == companyId)
            .ToListAsync();
    }

    public async Task<CompanyService> AddAsync(CompanyService companyService)
    {
        _dbContext.CompanyServices.Add(companyService);
        await _dbContext.SaveChangesAsync();
        return companyService;
    }

    public async Task UpdateAsync(CompanyService companyService)
    {
        _dbContext.CompanyServices.Update(companyService);
        await _dbContext.SaveChangesAsync();
    }

    public async Task DeleteAsync(CompanyService companyService)
    {
        _dbContext.CompanyServices.Remove(companyService);
        await _dbContext.SaveChangesAsync();
    }
}
