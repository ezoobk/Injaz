using System.Threading.Tasks;
using Injaz.Domain.Entities;

namespace Injaz.Application.Common.Interfaces;

public interface IOrderFinancialInfoRepository
{
    Task<OrderFinancialInfo?> GetByOrderIdAsync(long orderId);
    Task<OrderFinancialInfo> AddAsync(OrderFinancialInfo info);
    Task UpdateAsync(OrderFinancialInfo info);
    Task<System.Collections.Generic.List<OrderFinancialInfo>> GetAllByOrderIdAsync(long orderId);
    Task DeleteRangeAsync(System.Collections.Generic.IEnumerable<OrderFinancialInfo> records);
}
