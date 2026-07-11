using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.DTOs;
using Injaz.Application.Interfaces;
using Injaz.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Injaz.Application.Services;

namespace Injaz.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly InjazDbContext _dbContext;
    private readonly ICurrentUserService _currentUserService;
    private readonly IOrderService _orderService;

    public DashboardController(InjazDbContext dbContext, ICurrentUserService currentUserService, IOrderService orderService)
    {
        _dbContext = dbContext;
        _currentUserService = currentUserService;
        _orderService = orderService;
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var today = DateTime.UtcNow.Date;
        var startOfMonth = new DateTime(today.Year, today.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var sevenDaysAgo = today.AddDays(-6); // Last 7 days including today

        var response = new DashboardResponseDto();
        var kpis = new DashboardStatsDto();

        if (_currentUserService.Role == "SuperAdmin")
        {
            // Orders Today
            kpis.OrdersToday = await _dbContext.Orders
                .Where(o => o.CreatedAt >= today)
                .CountAsync();

            // Active Entities (Drivers)
            kpis.ActiveEntities = await _dbContext.Drivers
                .Where(d => d.IsActive)
                .CountAsync();

            // Monthly Revenue (Sum of Commission)
            kpis.MonthlyRevenue = await _dbContext.OrderFinancialInfos
                .Where(f => f.CreatedAt >= startOfMonth)
                .SumAsync(f => f.Commission);

            // Pending Settlements (unsettled driver/tenant records)
            kpis.PendingSettlements = await _dbContext.OrderFinancialInfos
                .Where(f => !f.IsCompanyPaid || (!f.IsDriverPaid && f.PaymentMethod == Injaz.Domain.Enums.PaymentMethod.Cash))
                .CountAsync();

            // Order Trends (Last 7 days)
            var recentOrdersQuery = await _dbContext.Orders
                .Where(o => o.CreatedAt >= sevenDaysAgo)
                .GroupBy(o => o.CreatedAt.Date)
                .Select(g => new { Date = g.Key, Count = g.Count() })
                .ToListAsync();

            response.OrderTrends = Enumerable.Range(0, 7)
                .Select(i => sevenDaysAgo.AddDays(i))
                .Select(d => new ChartDataDto
                {
                    Label = d.ToString("ddd"),
                    Value = recentOrdersQuery.FirstOrDefault(x => x.Date.Date == d.Date)?.Count ?? 0
                }).ToList();

            // Recent Orders
            var queryParams = new OrderQueryParameters { PageNumber = 1, PageSize = 5 };
            var pagedOrders = await _orderService.GetAllOrdersAsync(queryParams);
            response.RecentOrders = pagedOrders.Items.ToList();
        }
        else if (_currentUserService.Role == "CompanyAdmin" || _currentUserService.Role == "CompanyUser")
        {
            if (!_currentUserService.CompanyId.HasValue) return Forbid();
            long companyId = _currentUserService.CompanyId.Value;

            // Orders Today
            kpis.OrdersToday = await _dbContext.Orders
                .Where(o => o.CompanyId == companyId && o.CreatedAt >= today)
                .CountAsync();

            // Active Entities (Employees)
            kpis.ActiveEntities = await _dbContext.Employees
                .Where(e => e.CompanyId == companyId && e.IsActive)
                .CountAsync();

            // Monthly Revenue (Net Payouts)
            kpis.MonthlyRevenue = await (from f in _dbContext.OrderFinancialInfos
                                         join o in _dbContext.Orders on f.OrderId equals o.Id
                                         where f.CompanyId == companyId && f.CreatedAt >= startOfMonth
                                         select new { f, o })
                .SumAsync(x => (x.o.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice 
                                ? (x.f.ServiceFee - x.f.DeliveryFee) 
                                : x.f.ServiceFee) 
                                - x.f.Commission
                                - (x.f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? x.f.ExtraFeeAmount : 0)
                                + (x.f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? x.f.ExtraFeeAmount : 0));

            // Order Trends (Last 7 days)
            var recentOrdersQuery = await _dbContext.Orders
                .Where(o => o.CompanyId == companyId && o.CreatedAt >= sevenDaysAgo)
                .GroupBy(o => o.CreatedAt.Date)
                .Select(g => new { Date = g.Key, Count = g.Count() })
                .ToListAsync();

            response.OrderTrends = Enumerable.Range(0, 7)
                .Select(i => sevenDaysAgo.AddDays(i))
                .Select(d => new ChartDataDto
                {
                    Label = d.ToString("ddd"),
                    Value = recentOrdersQuery.FirstOrDefault(x => x.Date.Date == d.Date)?.Count ?? 0
                }).ToList();

            // Recent Orders
            var queryParams = new OrderQueryParameters { PageNumber = 1, PageSize = 5 };
            var pagedOrders = await _orderService.GetOrdersByCompanyIdAsync(companyId, queryParams);
            response.RecentOrders = pagedOrders.Items.ToList();
        }

        response.Kpis = kpis;
        return Ok(response);
    }
}
