using System.Collections.Generic;

namespace Injaz.Application.DTOs;

public class DashboardStatsDto
{
    public int OrdersToday { get; set; }
    public int ActiveEntities { get; set; }
    public decimal MonthlyRevenue { get; set; }
    public int PendingSettlements { get; set; }
}

public class ChartDataDto
{
    public string Label { get; set; } = string.Empty;
    public int Value { get; set; }
}

public class DashboardResponseDto
{
    public DashboardStatsDto Kpis { get; set; } = new();
    public List<ChartDataDto> OrderTrends { get; set; } = new();
    public List<OrderDto> RecentOrders { get; set; } = new();
}
