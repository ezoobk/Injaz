using System.Threading.Tasks;
using System.Collections.Generic;
using Injaz.Application.Common.Interfaces;
using Injaz.Domain.Entities;
using Injaz.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Injaz.Infrastructure.Repositories;

public class CompanyRepository : ICompanyRepository
{
    private readonly InjazDbContext _dbContext;

    public CompanyRepository(InjazDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<Company?> GetByIdAsync(long id)
    {
        return await _dbContext.Companies.FindAsync(id);
    }

    public async Task<Company?> GetBySlugAsync(string slug)
    {
        return await _dbContext.Companies.FirstOrDefaultAsync(c => c.TenantSlug == slug);
    }

    public async Task<IEnumerable<Company>> GetAllAsync()
    {
        return await _dbContext.Companies.ToListAsync();
    }

    public async Task<Company> AddAsync(Company company)
    {
        _dbContext.Companies.Add(company);
        await _dbContext.SaveChangesAsync();
        return company;
    }

    public async Task UpdateAsync(Company company)
    {
        _dbContext.Companies.Update(company);
        await _dbContext.SaveChangesAsync();
    }
}
