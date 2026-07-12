using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Domain.Entities;
using Injaz.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Injaz.Infrastructure.Repositories;

public class OrderFinancialInfoRepository : IOrderFinancialInfoRepository
{
    private readonly InjazDbContext _dbContext;

    public OrderFinancialInfoRepository(InjazDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<OrderFinancialInfo?> GetByOrderIdAsync(long orderId)
    {
        return await _dbContext.OrderFinancialInfos.FirstOrDefaultAsync(x => x.OrderId == orderId);
    }

    public async Task<OrderFinancialInfo> AddAsync(OrderFinancialInfo info)
    {
        _dbContext.OrderFinancialInfos.Add(info);
        await _dbContext.SaveChangesAsync();
        return info;
    }

    public async Task UpdateAsync(OrderFinancialInfo info)
    {
        _dbContext.OrderFinancialInfos.Update(info);
        await _dbContext.SaveChangesAsync();
    }

    public async Task<System.Collections.Generic.List<OrderFinancialInfo>> GetAllByOrderIdAsync(long orderId)
    {
        return await _dbContext.OrderFinancialInfos.Where(x => x.OrderId == orderId).ToListAsync();
    }

    public async Task DeleteRangeAsync(System.Collections.Generic.IEnumerable<OrderFinancialInfo> records)
    {
        _dbContext.OrderFinancialInfos.RemoveRange(records);
        await _dbContext.SaveChangesAsync();
    }
}
