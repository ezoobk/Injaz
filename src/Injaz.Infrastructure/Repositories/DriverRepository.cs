using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Domain.Entities;
using Injaz.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Injaz.Infrastructure.Repositories;

public class DriverRepository : IDriverRepository
{
    private readonly InjazDbContext _dbContext;

    public DriverRepository(InjazDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<Driver?> GetByIdAsync(long id)
    {
        return await _dbContext.Drivers.FindAsync(id);
    }

    public async Task<IEnumerable<Driver>> GetAllAsync()
    {
        return await _dbContext.Drivers.ToListAsync();
    }

    public async Task<Driver> AddAsync(Driver driver)
    {
        _dbContext.Drivers.Add(driver);
        await _dbContext.SaveChangesAsync();
        return driver;
    }

    public async Task UpdateAsync(Driver driver)
    {
        _dbContext.Drivers.Update(driver);
        await _dbContext.SaveChangesAsync();
    }

    public async Task DeleteAsync(Driver driver)
    {
        _dbContext.Drivers.Remove(driver);
        await _dbContext.SaveChangesAsync();
    }
}
