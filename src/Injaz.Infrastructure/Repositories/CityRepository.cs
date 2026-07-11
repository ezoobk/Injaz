using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Domain.Entities;
using Injaz.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Injaz.Infrastructure.Repositories;

public class CityRepository : ICityRepository
{
    private readonly InjazDbContext _dbContext;

    public CityRepository(InjazDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IEnumerable<City>> GetAllAsync()
    {
        return await _dbContext.Cities.ToListAsync();
    }

    public async Task<City> AddAsync(City city)
    {
        _dbContext.Cities.Add(city);
        await _dbContext.SaveChangesAsync();
        return city;
    }
}
