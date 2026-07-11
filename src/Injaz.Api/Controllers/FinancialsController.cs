using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Injaz.Api.Controllers;

public class SettleFinancialsDto
{
    public bool? IsCompanyPaid { get; set; }
    public bool? IsDriverPaid { get; set; }
    public bool? CustomerPaid { get; set; }
}

public class BatchSettleDto
{
    public System.Collections.Generic.List<long> FinancialRecordIds { get; set; } = new();
}

[ApiController]
[Route("api/[controller]")]
public class FinancialsController : ControllerBase
{
    private readonly InjazDbContext _dbContext;
    private readonly ICurrentUserService _currentUserService;

    public FinancialsController(InjazDbContext dbContext, ICurrentUserService currentUserService)
    {
        _dbContext = dbContext;
        _currentUserService = currentUserService;
    }

    [HttpGet("global")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetGlobalFinancials([FromQuery] FinancialQueryParameters query)
    {
        var baseQuery = from f in _dbContext.OrderFinancialInfos
                        join o in _dbContext.Orders
                            .Include(o => o.OrderItems).ThenInclude(oi => oi.CompanyService)
                            .Include(o => o.OrderEmployees).ThenInclude(oe => oe.Employee)
                        on f.OrderId equals o.Id
                        join d in _dbContext.Drivers on o.DriverId equals d.Id into dGroup
                        from d in dGroup.DefaultIfEmpty()
                        join u in _dbContext.Users on d.UserId equals u.Id into uGroup
                        from u in uGroup.DefaultIfEmpty()
                        select new { Financials = f, Order = o, DriverName = u != null ? u.FullName : null };

        if (!string.IsNullOrEmpty(query.SearchTerm))
        {
            var searchTerm = query.SearchTerm.ToLower();
            baseQuery = baseQuery.Where(x => x.Order.OrderCode.ToLower().Contains(searchTerm) || x.Order.CustomerName.ToLower().Contains(searchTerm));
        }

        if (query.IsSettled.HasValue)
        {
            if (query.IsSettled.Value)
            {
                baseQuery = baseQuery.Where(x => x.Financials.IsCompanyPaid || x.Financials.IsDriverPaid);
            }
            else
            {
                baseQuery = baseQuery.Where(x => !x.Financials.IsCompanyPaid && !x.Financials.IsDriverPaid);
            }
        }

        if (query.TenantId.HasValue)
        {
            baseQuery = baseQuery.Where(f => f.Order.CompanyId == query.TenantId.Value);
        }

        if (query.SettlementStatus == "Settled")
        {
            baseQuery = baseQuery.Where(f => f.Financials.IsCompanyPaid == true && f.Financials.IsDriverPaid == true);
        }
        else if (query.SettlementStatus == "Unsettled")
        {
            baseQuery = baseQuery.Where(f => f.Financials.IsCompanyPaid == false || f.Financials.IsDriverPaid == false);
        }

        var totalCount = await baseQuery.CountAsync();
        var items = await baseQuery.OrderByDescending(x => x.Financials.Id)
                                   .Skip((query.PageNumber - 1) * query.PageSize)
                                   .Take(query.PageSize)
                                   .ToListAsync();

        var dtos = items.Select(x => new OrderFinancialInfoDto {
            Id = x.Financials.Id,
            OrderId = x.Financials.OrderId,
            CompanyId = x.Financials.CompanyId,
            ServiceFee = x.Financials.ServiceFee,
            ExtraFees = x.Financials.ExtraFees,
            CollectedAmount = x.Financials.CollectedAmount,
            DeliveryFee = x.Financials.DeliveryFee,
            Commission = x.Financials.Commission,
            PaymentMethod = x.Financials.PaymentMethod,
            CustomerPaid = x.Financials.CustomerPaid,
            IsCompanyPaid = x.Financials.IsCompanyPaid,
            IsDriverPaid = x.Financials.IsDriverPaid,
            OrderCode = x.Order.OrderCode,
            CustomerName = x.Order.CustomerName,
            DriverId = x.Order.DriverId,
            DriverName = x.DriverName,
            CustomerPhone = x.Order.CustomerPhone,
            ServicesRequested = x.Order.OrderItems != null 
                ? string.Join(", ", x.Order.OrderItems.Where(oi => oi.CompanyService != null).Select(oi => oi.CompanyService.ServiceName)) 
                : "",
            AssignedEmployees = x.Order.OrderEmployees != null 
                ? string.Join(", ", x.Order.OrderEmployees.Where(oe => oe.Employee != null).Select(oe => oe.Employee.FirstName + " " + oe.Employee.LastName)) 
                : "",
            DeliveryFeeStrategy = x.Order.DeliveryFeeStrategy,
            ExtraFeeAmount = x.Financials.ExtraFeeAmount,
            ExtraFeeType = x.Financials.ExtraFeeType,
            AdjustmentReason = x.Financials.AdjustmentReason,
            ExpectedTotal = ((x.Order.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice) 
                            ? x.Financials.ServiceFee 
                            : (x.Financials.ServiceFee + x.Financials.DeliveryFee)) +
                            (x.Financials.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? x.Financials.ExtraFeeAmount :
                             x.Financials.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? -x.Financials.ExtraFeeAmount : 0)
        });

        return Ok(new PagedResult<OrderFinancialInfoDto>
        {
            Items = dtos,
            TotalCount = totalCount,
            TotalPages = (int)System.Math.Ceiling(totalCount / (double)query.PageSize),
            CurrentPage = query.PageNumber
        });
    }

    [HttpGet("balances/drivers")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetDriverBalances()
    {
        var balances = await (from f in _dbContext.OrderFinancialInfos
                              join o in _dbContext.Orders on f.OrderId equals o.Id
                              join d in _dbContext.Drivers on o.DriverId equals d.Id
                              join u in _dbContext.Users on d.UserId equals u.Id
                              where f.IsDriverPaid == false && o.DriverId != null && f.PaymentMethod == Injaz.Domain.Enums.PaymentMethod.Cash
                              group f by new { o.DriverId, u.FullName } into g
                              select new 
                              {
                                  DriverId = g.Key.DriverId.Value,
                                  DriverName = g.Key.FullName,
                                  UnsettledCount = g.Count(),
                                  TotalAmount = g.Sum(x => (x.CollectedAmount ?? 0) - x.DeliveryFee)
                              }).ToListAsync();

        return Ok(balances);
    }

    [HttpGet("balances/tenants")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetTenantBalances()
    {
        var balances = await (from f in _dbContext.OrderFinancialInfos
                              join o in _dbContext.Orders on f.OrderId equals o.Id
                              join c in _dbContext.Companies on o.CompanyId equals c.Id
                              where f.IsCompanyPaid == false
                              group new { f, o } by new { o.CompanyId, c.Name } into g
                              select new 
                              {
                                  CompanyId = g.Key.CompanyId,
                                  CompanyName = g.Key.Name,
                                  UnsettledCount = g.Count(),
                                  TotalPayout = g.Sum(x => 
                                      (x.o.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice 
                                          ? (x.f.ServiceFee - x.f.DeliveryFee) 
                                          : x.f.ServiceFee) 
                                      - x.f.Commission 
                                      - (x.f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? x.f.ExtraFeeAmount : 0) 
                                      + (x.f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? x.f.ExtraFeeAmount : 0)
                                  )
                              }).ToListAsync();

        return Ok(balances);
    }

    [HttpGet("company/{companyId}")]
    [Authorize(Roles = "SuperAdmin, CompanyAdmin")]
    public async Task<IActionResult> GetCompanyFinancials(long companyId, [FromQuery] FinancialQueryParameters query)
    {
        if (_currentUserService.Role == "CompanyAdmin" && _currentUserService.CompanyId != companyId)
            return Forbid();

        var baseQuery = from f in _dbContext.OrderFinancialInfos
                        join o in _dbContext.Orders on f.OrderId equals o.Id
                        join d in _dbContext.Drivers on o.DriverId equals d.Id into dGroup
                        from d in dGroup.DefaultIfEmpty()
                        join u in _dbContext.Users on d.UserId equals u.Id into uGroup
                        from u in uGroup.DefaultIfEmpty()
                        where f.CompanyId == companyId
                        select new { Financials = f, Order = o, DriverName = u != null ? u.FullName : null };

        if (!string.IsNullOrEmpty(query.SearchTerm))
        {
            var searchTerm = query.SearchTerm.ToLower();
            baseQuery = baseQuery.Where(x => x.Order.OrderCode.ToLower().Contains(searchTerm) || x.Order.CustomerName.ToLower().Contains(searchTerm));
        }

        if (query.IsSettled.HasValue)
        {
            baseQuery = baseQuery.Where(x => x.Financials.IsCompanyPaid == query.IsSettled.Value);
        }

        var totalCount = await baseQuery.CountAsync();
        var items = await baseQuery.OrderByDescending(x => x.Financials.Id)
                                   .Skip((query.PageNumber - 1) * query.PageSize)
                                   .Take(query.PageSize)
                                   .ToListAsync();

        var dtos = items.Select(x => new OrderFinancialInfoDto {
            Id = x.Financials.Id,
            OrderId = x.Financials.OrderId,
            CompanyId = x.Financials.CompanyId,
            ServiceFee = x.Financials.ServiceFee,
            ExtraFees = x.Financials.ExtraFees,
            CollectedAmount = x.Financials.CollectedAmount,
            DeliveryFee = x.Financials.DeliveryFee,
            Commission = x.Financials.Commission,
            PaymentMethod = x.Financials.PaymentMethod,
            CustomerPaid = x.Financials.CustomerPaid,
            IsCompanyPaid = x.Financials.IsCompanyPaid,
            IsDriverPaid = x.Financials.IsDriverPaid,
            OrderCode = x.Order.OrderCode,
            CustomerName = x.Order.CustomerName,
            DriverId = x.Order.DriverId,
            DriverName = x.DriverName,
            ExtraFeeAmount = x.Financials.ExtraFeeAmount,
            ExtraFeeType = x.Financials.ExtraFeeType,
            AdjustmentReason = x.Financials.AdjustmentReason,
            ExpectedTotal = ((x.Order.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice) 
                            ? x.Financials.ServiceFee 
                            : (x.Financials.ServiceFee + x.Financials.DeliveryFee)) +
                            (x.Financials.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? x.Financials.ExtraFeeAmount :
                             x.Financials.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? -x.Financials.ExtraFeeAmount : 0)
        });

        return Ok(new PagedResult<OrderFinancialInfoDto>
        {
            Items = dtos,
            TotalCount = totalCount,
            TotalPages = (int)System.Math.Ceiling(totalCount / (double)query.PageSize),
            CurrentPage = query.PageNumber
        });
    }

    [HttpGet("driver")]
    [Authorize(Roles = "Driver")]
    public async Task<IActionResult> GetDriverFinancials([FromQuery] FinancialQueryParameters query)
    {
        var driver = await _dbContext.Drivers.FirstOrDefaultAsync(d => d.UserId == _currentUserService.UserId);
        if (driver == null) return Forbid();

        var baseQuery = from f in _dbContext.OrderFinancialInfos
                        join o in _dbContext.Orders on f.OrderId equals o.Id
                        join d in _dbContext.Drivers on o.DriverId equals d.Id into dGroup
                        from d in dGroup.DefaultIfEmpty()
                        join u in _dbContext.Users on d.UserId equals u.Id into uGroup
                        from u in uGroup.DefaultIfEmpty()
                        where o.DriverId == driver.Id
                        select new { Financials = f, Order = o, DriverName = u != null ? u.FullName : null };

        if (!string.IsNullOrEmpty(query.SearchTerm))
        {
            var searchTerm = query.SearchTerm.ToLower();
            baseQuery = baseQuery.Where(x => x.Order.OrderCode.ToLower().Contains(searchTerm) || x.Order.CustomerName.ToLower().Contains(searchTerm));
        }

        if (query.IsSettled.HasValue)
        {
            baseQuery = baseQuery.Where(x => x.Financials.IsDriverPaid == query.IsSettled.Value);
        }

        var totalCount = await baseQuery.CountAsync();
        var items = await baseQuery.OrderByDescending(x => x.Financials.Id)
                                   .Skip((query.PageNumber - 1) * query.PageSize)
                                   .Take(query.PageSize)
                                   .ToListAsync();

        var dtos = items.Select(x => new OrderFinancialInfoDto {
            Id = x.Financials.Id,
            OrderId = x.Financials.OrderId,
            CompanyId = x.Financials.CompanyId,
            ServiceFee = x.Financials.ServiceFee,
            ExtraFees = x.Financials.ExtraFees,
            CollectedAmount = x.Financials.CollectedAmount,
            DeliveryFee = x.Financials.DeliveryFee,
            Commission = x.Financials.Commission,
            PaymentMethod = x.Financials.PaymentMethod,
            CustomerPaid = x.Financials.CustomerPaid,
            IsCompanyPaid = x.Financials.IsCompanyPaid,
            IsDriverPaid = x.Financials.IsDriverPaid,
            OrderCode = x.Order.OrderCode,
            CustomerName = x.Order.CustomerName,
            DriverId = x.Order.DriverId,
            DriverName = x.DriverName,
            ExtraFeeAmount = x.Financials.ExtraFeeAmount,
            ExtraFeeType = x.Financials.ExtraFeeType,
            AdjustmentReason = x.Financials.AdjustmentReason,
            ExpectedTotal = ((x.Order.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice) 
                            ? x.Financials.ServiceFee 
                            : (x.Financials.ServiceFee + x.Financials.DeliveryFee)) +
                            (x.Financials.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? x.Financials.ExtraFeeAmount :
                             x.Financials.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? -x.Financials.ExtraFeeAmount : 0)
        });

        return Ok(new PagedResult<OrderFinancialInfoDto>
        {
            Items = dtos,
            TotalCount = totalCount,
            TotalPages = (int)System.Math.Ceiling(totalCount / (double)query.PageSize),
            CurrentPage = query.PageNumber
        });
    }

    [HttpGet("kpis/global")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetGlobalKpis()
    {
        var financials = _dbContext.OrderFinancialInfos;
        var totalPlatformRevenue = await financials.SumAsync(f => f.Commission);
        var totalOwedToCompanies = await (from f in _dbContext.OrderFinancialInfos
                                          join o in _dbContext.Orders on f.OrderId equals o.Id
                                          where !f.IsCompanyPaid
                                          select new { f, o })
            .SumAsync(x => (x.o.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice 
                            ? (x.f.ServiceFee - x.f.DeliveryFee) 
                            : x.f.ServiceFee) 
                            - x.f.Commission
                            - (x.f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? x.f.ExtraFeeAmount : 0)
                            + (x.f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? x.f.ExtraFeeAmount : 0));
        var totalOwedToDrivers = await financials.Where(f => !f.IsDriverPaid).SumAsync(f => f.DeliveryFee);

        return Ok(new GlobalFinancialKpiDto
        {
            TotalPlatformRevenue = totalPlatformRevenue,
            TotalOwedToCompanies = totalOwedToCompanies,
            TotalOwedToDrivers = totalOwedToDrivers
        });
    }

    [HttpGet("kpis/company/{companyId}")]
    [Authorize(Roles = "SuperAdmin, CompanyAdmin")]
    public async Task<IActionResult> GetCompanyKpis(long companyId)
    {
        if (_currentUserService.Role == "CompanyAdmin" && _currentUserService.CompanyId != companyId)
            return Forbid();

        var financials = _dbContext.OrderFinancialInfos.Where(f => f.CompanyId == companyId);
        var totalRevenue = await financials.SumAsync(f => f.ServiceFee + (f.ExtraFees ?? 0));
        var netEarnings = await (from f in _dbContext.OrderFinancialInfos
                                 join o in _dbContext.Orders on f.OrderId equals o.Id
                                 where f.CompanyId == companyId
                                 select new { f, o })
            .SumAsync(x => (x.o.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice 
                            ? (x.f.ServiceFee - x.f.DeliveryFee) 
                            : x.f.ServiceFee) 
                            - x.f.Commission
                            - (x.f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? x.f.ExtraFeeAmount : 0)
                            + (x.f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? x.f.ExtraFeeAmount : 0));

        var pendingPayouts = await (from f in _dbContext.OrderFinancialInfos
                                    join o in _dbContext.Orders on f.OrderId equals o.Id
                                    where f.CompanyId == companyId && !f.IsCompanyPaid
                                    select new { f, o })
            .SumAsync(x => (x.o.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice 
                            ? (x.f.ServiceFee - x.f.DeliveryFee) 
                            : x.f.ServiceFee) 
                            - x.f.Commission
                            - (x.f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? x.f.ExtraFeeAmount : 0)
                            + (x.f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? x.f.ExtraFeeAmount : 0));

        return Ok(new CompanyFinancialKpiDto
        {
            TotalRevenue = totalRevenue,
            NetEarnings = netEarnings,
            PendingPayouts = pendingPayouts
        });
    }

    [HttpGet("kpis/driver")]
    [Authorize(Roles = "Driver")]
    public async Task<IActionResult> GetDriverKpis()
    {
        var driver = await _dbContext.Drivers.FirstOrDefaultAsync(d => d.UserId == _currentUserService.UserId);
        if (driver == null) return Forbid();

        var financials = from f in _dbContext.OrderFinancialInfos
                         join o in _dbContext.Orders on f.OrderId equals o.Id
                         where o.DriverId == driver.Id
                         select f;

        var totalEarned = await financials.SumAsync(f => f.DeliveryFee);
        var pendingPayouts = await financials.Where(f => !f.IsDriverPaid).SumAsync(f => f.DeliveryFee);

        return Ok(new DriverFinancialKpiDto
        {
            TotalEarned = totalEarned,
            PendingPayouts = pendingPayouts
        });
    }

    [HttpPatch("{id}/settle")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> SettleFinancials(long id, [FromBody] SettleFinancialsDto dto)
    {
        var info = await _dbContext.OrderFinancialInfos.FindAsync(id);
        if (info == null) return NotFound();

        if (dto.IsCompanyPaid.HasValue) info.IsCompanyPaid = dto.IsCompanyPaid.Value;
        if (dto.IsDriverPaid.HasValue) info.IsDriverPaid = dto.IsDriverPaid.Value;
        if (dto.CustomerPaid.HasValue) info.CustomerPaid = dto.CustomerPaid.Value;

        if (info.CustomerPaid)
        {
            decimal adjustment = info.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? info.ExtraFeeAmount :
                                 info.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? -info.ExtraFeeAmount : 0;
            
            var order = await _dbContext.Orders.FindAsync(info.OrderId);
            if (order != null)
            {
                decimal baseExpected = order.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice 
                    ? info.ServiceFee 
                    : (info.ServiceFee + info.DeliveryFee);

                info.CollectedAmount = baseExpected + adjustment;
            }
            else
            {
                info.CollectedAmount = info.ServiceFee + info.DeliveryFee + adjustment; // Fallback
            }
        }

        await _dbContext.SaveChangesAsync();
        return Ok(info);
    }

    [HttpPatch("{orderId}/adjust")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> AdjustFinancials(long orderId, [FromBody] AdjustFinancialsDto dto)
    {
        var info = await _dbContext.OrderFinancialInfos.FirstOrDefaultAsync(f => f.OrderId == orderId);
        if (info == null) return NotFound();

        info.ExtraFeeAmount = dto.Amount;
        info.ExtraFeeType = dto.Type;
        info.AdjustmentReason = dto.Reason;

        await _dbContext.SaveChangesAsync();
        return Ok(info);
    }

    [HttpGet("unsettled/driver/{driverId}")]
    [Authorize(Roles = "SuperAdmin, Driver")]
    public async Task<IActionResult> GetUnsettledDriverFinancials(long driverId)
    {
        if (_currentUserService.Role == "Driver")
        {
            var currentDriver = await _dbContext.Drivers.FirstOrDefaultAsync(d => d.UserId == _currentUserService.UserId);
            if (currentDriver == null || currentDriver.Id != driverId)
                return Forbid();
        }

        var financials = await (from f in _dbContext.OrderFinancialInfos
                                join o in _dbContext.Orders on f.OrderId equals o.Id
                                join d in _dbContext.Drivers on o.DriverId equals d.Id into dGroup
                                from d in dGroup.DefaultIfEmpty()
                                join u in _dbContext.Users on d.UserId equals u.Id into uGroup
                                from u in uGroup.DefaultIfEmpty()
                                where o.DriverId == driverId 
                                      && f.PaymentMethod == Injaz.Domain.Enums.PaymentMethod.Cash 
                                      && !f.IsDriverPaid
                                select new {
                                    Financials = f,
                                    Order = o,
                                    DriverName = u != null ? u.FullName : null
                                }).ToListAsync();

        return Ok(financials.Select(x => new {
            x.Financials.Id,
            x.Financials.OrderId,
            x.Financials.CompanyId,
            x.Financials.ServiceFee,
            x.Financials.ExtraFees,
            x.Financials.CollectedAmount,
            x.Financials.DeliveryFee,
            x.Financials.Commission,
            x.Financials.PaymentMethod,
            x.Financials.CustomerPaid,
            x.Financials.IsCompanyPaid,
            x.Financials.IsDriverPaid,
            OrderCode = x.Order.OrderCode,
            CustomerName = x.Order.CustomerName,
            OrderDate = x.Order.CreatedAt,
            DriverId = x.Order.DriverId,
            DriverName = x.DriverName
        }));
    }

    [HttpGet("unsettled/tenant/{companyId}")]
    [Authorize(Roles = "SuperAdmin, CompanyAdmin")]
    public async Task<IActionResult> GetUnsettledTenantFinancials(long companyId)
    {
        if (_currentUserService.Role == "CompanyAdmin" && _currentUserService.CompanyId != companyId)
            return Forbid();

        var financials = await (from f in _dbContext.OrderFinancialInfos
                                join o in _dbContext.Orders on f.OrderId equals o.Id
                                where f.CompanyId == companyId && !f.IsCompanyPaid
                                select new {
                                    Financials = f,
                                    Order = o
                                }).ToListAsync();

        return Ok(financials.Select(x => new {
            x.Financials.Id,
            x.Financials.OrderId,
            x.Financials.CompanyId,
            x.Financials.ServiceFee,
            x.Financials.ExtraFees,
            x.Financials.CollectedAmount,
            x.Financials.DeliveryFee,
            x.Financials.Commission,
            x.Financials.PaymentMethod,
            x.Financials.CustomerPaid,
            x.Financials.IsCompanyPaid,
            x.Financials.IsDriverPaid,
            OrderCode = x.Order.OrderCode,
            CustomerName = x.Order.CustomerName,
            OrderDate = x.Order.CreatedAt,
            DriverId = x.Order.DriverId
        }));
    }

    [HttpPost("settle/driver")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> BatchSettleDriver([FromBody] BatchSettleDto dto)
    {
        var records = await _dbContext.OrderFinancialInfos
            .Where(f => dto.FinancialRecordIds.Contains(f.Id))
            .ToListAsync();

        var settledData = await (from f in _dbContext.OrderFinancialInfos
            join o in _dbContext.Orders.Include(o => o.OrderItems).ThenInclude(oi => oi.CompanyService) on f.OrderId equals o.Id
            where dto.FinancialRecordIds.Contains(f.Id)
            select new {
                Financial = f,
                Order = o,
                Employees = (from oe in _dbContext.OrderEmployees
                             join e in _dbContext.Employees on oe.EmployeeId equals e.Id
                             where oe.OrderId == o.Id
                             select e).ToList()
            }).ToListAsync();

        var firstData = settledData.FirstOrDefault();
        string driverName = "Unknown Driver";
        long entityId = 0;
        if (firstData?.Order?.DriverId != null)
        {
            entityId = firstData.Order.DriverId.Value;
            var driverAndUser = await (from d in _dbContext.Drivers
                                       join u in _dbContext.Users on d.UserId equals u.Id
                                       where d.Id == entityId
                                       select u.FullName).FirstOrDefaultAsync();
            if (driverAndUser != null) driverName = driverAndUser;
        }

        decimal totalAmount = settledData.Sum(r => {
            decimal adj = r.Financial.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? r.Financial.ExtraFeeAmount :
                          r.Financial.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? -r.Financial.ExtraFeeAmount : 0;
            decimal baseExpected = r.Order.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice ? r.Financial.ServiceFee : (r.Financial.ServiceFee + r.Financial.DeliveryFee);
            decimal finalCollected = baseExpected + adj;
            return finalCollected - r.Financial.DeliveryFee; // DriverDebt
        });

        var today = DateTime.UtcNow.Date;
        var todayBatchCount = await _dbContext.SettlementBatches
            .CountAsync(b => b.CreatedAt >= today);
        var sequence = (todayBatchCount + 1).ToString("D3");
        var dateStr = DateTime.UtcNow.ToString("yyMMdd");
        var generatedReference = $"DRV-{dateStr}-{sequence}";

        var batch = new Injaz.Domain.Entities.SettlementBatch
        {
            EntityType = "Driver",
            EntityId = entityId,
            TotalAmount = totalAmount,
            PaymentMethod = "Cash",
            ReferenceNumber = generatedReference,
            ProcessedByUserId = _currentUserService.UserId.ToString()
        };
        _dbContext.SettlementBatches.Add(batch);
        await _dbContext.SaveChangesAsync();

        foreach(var record in records)
        {
            record.IsDriverPaid = true;
            record.DriverSettlementBatchId = batch.Id;
        }
        await _dbContext.SaveChangesAsync();

        var receipt = new SettlementReceiptDto
        {
            ReceiptNumber = generatedReference,
            SettlementDate = batch.CreatedAt,
            SettledEntityName = driverName,
            Type = "Driver",
            TotalAmountSettled = totalAmount,
            Items = settledData.Select(r => {
                decimal adj = r.Financial.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? r.Financial.ExtraFeeAmount :
                              r.Financial.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? -r.Financial.ExtraFeeAmount : 0;
                decimal baseExpected = r.Order.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice ? r.Financial.ServiceFee : (r.Financial.ServiceFee + r.Financial.DeliveryFee);
                decimal finalCollected = baseExpected + adj;
                return new ReceiptItemDto
                {
                    OrderCode = r.Order?.OrderCode ?? "",
                    CustomerName = r.Order?.CustomerName ?? "",
                    CustomerPhone = r.Order?.CustomerPhone ?? "",
                    ServicesRequested = r.Order?.OrderItems != null ? string.Join(", ", r.Order.OrderItems.Where(oi => oi.CompanyService != null).Select(oi => oi.CompanyService.ServiceName)) : "",
                    ServiceFee = r.Financial.ServiceFee,
                    DeliveryFee = r.Financial.DeliveryFee,
                    Commission = r.Financial.Commission,
                    CollectedAmount = finalCollected,
                    TotalCalculated = finalCollected - r.Financial.DeliveryFee, // DriverDebt
                    AssignedEmployees = r.Employees != null 
                        ? string.Join(", ", r.Employees.Select(e => $"{e.FirstName} {e.LastName}".Trim()))
                        : "",
                    ExtraFeeAmount = r.Financial.ExtraFeeAmount,
                    ExtraFeeType = r.Financial.ExtraFeeType
                };
            }).ToList()
        };

        return Ok(receipt);
    }

    [HttpPost("settle/tenant")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> BatchSettleTenant([FromBody] BatchSettleDto dto)
    {
        var records = await _dbContext.OrderFinancialInfos
            .Where(f => dto.FinancialRecordIds.Contains(f.Id))
            .ToListAsync();

        var settledData = await (from f in _dbContext.OrderFinancialInfos
            join o in _dbContext.Orders.Include(o => o.OrderItems).ThenInclude(oi => oi.CompanyService) on f.OrderId equals o.Id
            where dto.FinancialRecordIds.Contains(f.Id)
            select new {
                Financial = f,
                Order = o,
                Employees = (from oe in _dbContext.OrderEmployees
                             join e in _dbContext.Employees on oe.EmployeeId equals e.Id
                             where oe.OrderId == o.Id
                             select e).ToList()
            }).ToListAsync();

        var firstData = settledData.FirstOrDefault();
        string companyName = "Unknown Company";
        long entityId = 0;
        if (firstData != null)
        {
            entityId = firstData.Financial.CompanyId;
            var company = await _dbContext.Companies.FirstOrDefaultAsync(c => c.Id == entityId);
            if (company != null) companyName = company.Name;
        }

        decimal totalAmount = settledData.Sum(r => {
            decimal adj = r.Financial.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? r.Financial.ExtraFeeAmount :
                          r.Financial.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? -r.Financial.ExtraFeeAmount : 0;
            decimal tenantNet = (r.Order.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice ? (r.Financial.ServiceFee - r.Financial.DeliveryFee) : r.Financial.ServiceFee) 
                                - r.Financial.Commission + adj;
            return tenantNet;
        });

        var today = DateTime.UtcNow.Date;
        var todayBatchCount = await _dbContext.SettlementBatches
            .CountAsync(b => b.CreatedAt >= today);
        var sequence = (todayBatchCount + 1).ToString("D3");
        var dateStr = DateTime.UtcNow.ToString("yyMMdd");
        var generatedReference = $"TEN-{dateStr}-{sequence}";

        var batch = new Injaz.Domain.Entities.SettlementBatch
        {
            EntityType = "Tenant",
            EntityId = entityId,
            TotalAmount = totalAmount,
            PaymentMethod = "Cash",
            ReferenceNumber = generatedReference,
            ProcessedByUserId = _currentUserService.UserId.ToString()
        };
        _dbContext.SettlementBatches.Add(batch);
        await _dbContext.SaveChangesAsync();

        foreach(var record in records)
        {
            record.IsCompanyPaid = true;
            record.TenantSettlementBatchId = batch.Id;
        }
        await _dbContext.SaveChangesAsync();

        var receipt = new SettlementReceiptDto
        {
            ReceiptNumber = generatedReference,
            SettlementDate = batch.CreatedAt,
            SettledEntityName = companyName,
            Type = "Tenant",
            TotalAmountSettled = totalAmount,
            Items = settledData.Select(r => {
                decimal adj = r.Financial.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? r.Financial.ExtraFeeAmount :
                              r.Financial.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? -r.Financial.ExtraFeeAmount : 0;
                decimal baseExpected = r.Order.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice ? r.Financial.ServiceFee : (r.Financial.ServiceFee + r.Financial.DeliveryFee);
                decimal finalCollected = baseExpected + adj;
                decimal tenantNet = (r.Order.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice ? (r.Financial.ServiceFee - r.Financial.DeliveryFee) : r.Financial.ServiceFee) 
                                    - r.Financial.Commission + adj;
                
                return new ReceiptItemDto
                {
                    OrderCode = r.Order?.OrderCode ?? "",
                    CustomerName = r.Order?.CustomerName ?? "",
                    CustomerPhone = r.Order?.CustomerPhone ?? "",
                    ServicesRequested = r.Order?.OrderItems != null ? string.Join(", ", r.Order.OrderItems.Where(oi => oi.CompanyService != null).Select(oi => oi.CompanyService.ServiceName)) : "",
                    ServiceFee = r.Financial.ServiceFee,
                    DeliveryFee = r.Financial.DeliveryFee,
                    Commission = r.Financial.Commission,
                    CollectedAmount = finalCollected,
                    TotalCalculated = tenantNet,
                    AssignedEmployees = r.Employees != null 
                        ? string.Join(", ", r.Employees.Select(e => $"{e.FirstName} {e.LastName}".Trim()))
                        : "",
                    ExtraFeeAmount = r.Financial.ExtraFeeAmount,
                    ExtraFeeType = r.Financial.ExtraFeeType
                };
            }).ToList()
        };

        return Ok(receipt);
    }

    [HttpGet("settlements/log")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetSettlementLog([FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string? searchTerm = null, [FromQuery] DateTime? startDate = null, [FromQuery] DateTime? endDate = null)
    {
        var query = _dbContext.SettlementBatches
            .Include(b => b.TenantFinancialRecords)
            .Include(b => b.DriverFinancialRecords)
            .AsQueryable();

        if (!string.IsNullOrEmpty(searchTerm))
        {
            var term = searchTerm.ToLower();
            var matchingOrderIds = _dbContext.Orders.Where(o => o.OrderCode.ToLower().Contains(term)).Select(o => o.Id).ToList();

            query = query.Where(b => 
                b.TenantFinancialRecords.Any(f => matchingOrderIds.Contains(f.OrderId)) ||
                b.DriverFinancialRecords.Any(f => matchingOrderIds.Contains(f.OrderId)) ||
                (b.EntityType == "Tenant" && _dbContext.Companies.Any(c => c.Id == b.EntityId && c.Name.ToLower().Contains(term))) ||
                (b.EntityType == "Driver" && _dbContext.Drivers.Any(d => d.Id == b.EntityId && _dbContext.Users.Any(u => u.Id == d.UserId && u.FullName.ToLower().Contains(term))))
            );
        }

        if (startDate.HasValue)
        {
            query = query.Where(b => b.CreatedAt >= startDate.Value);
        }

        if (endDate.HasValue)
        {
            var endOfDay = endDate.Value.AddDays(1).AddTicks(-1);
            query = query.Where(b => b.CreatedAt <= endOfDay);
        }

        var totalCount = await query.CountAsync();

        var batches = await query
            .OrderByDescending(b => b.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        // 1. Resolve Entity Names
        var tenantIds = batches.Where(b => b.EntityType == "Tenant").Select(b => b.EntityId).Distinct().ToList();
        var driverIds = batches.Where(b => b.EntityType == "Driver").Select(b => b.EntityId).Distinct().ToList();

        var tenants = await _dbContext.Companies.Where(c => tenantIds.Contains(c.Id)).ToDictionaryAsync(c => c.Id, c => c.Name);
        var drivers = await (from d in _dbContext.Drivers
                             join u in _dbContext.Users on d.UserId equals u.Id
                             where driverIds.Contains(d.Id)
                             select new { d.Id, u.FullName }).ToDictionaryAsync(x => x.Id, x => x.FullName);

        // 2. Resolve Nested Orders (Since OrderFinancialInfo does not have an Order navigation property)
        var orderIds = batches.SelectMany(b => b.TenantFinancialRecords.Select(f => f.OrderId).Concat(b.DriverFinancialRecords.Select(f => f.OrderId))).Distinct().ToList();
        var orders = await _dbContext.Orders
            .Include(o => o.OrderItems).ThenInclude(oi => oi.CompanyService)
            .Include(o => o.OrderEmployees).ThenInclude(oe => oe.Employee)
            .Where(o => orderIds.Contains(o.Id))
            .ToDictionaryAsync(o => o.Id);

        var dtos = batches.Select(b => new SettlementBatchDto
        {
            Id = b.Id,
            EntityType = b.EntityType,
            EntityId = b.EntityId,
            TotalAmount = b.TotalAmount,
            PaymentMethod = b.PaymentMethod,
            ProcessedByUserId = b.ProcessedByUserId,
            CreatedAt = b.CreatedAt,
            ReferenceNumber = b.ReferenceNumber,
            EntityName = b.EntityType == "Tenant" 
                ? (tenants.ContainsKey(b.EntityId) ? tenants[b.EntityId] : "Unknown") 
                : (drivers.ContainsKey(b.EntityId) ? drivers[b.EntityId] : "Unknown"),
            Items = (b.EntityType == "Tenant" ? b.TenantFinancialRecords : b.DriverFinancialRecords).Select(f => {
                var order = orders.ContainsKey(f.OrderId) ? orders[f.OrderId] : null;
                
                decimal adj = f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? f.ExtraFeeAmount :
                              f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? -f.ExtraFeeAmount : 0;
                
                decimal baseExpected = order?.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice ? f.ServiceFee : (f.ServiceFee + f.DeliveryFee);
                decimal finalCollected = baseExpected + adj;
                
                decimal totalCalc = b.EntityType == "Driver" 
                    ? (finalCollected - f.DeliveryFee) 
                    : ((order?.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice ? (f.ServiceFee - f.DeliveryFee) : f.ServiceFee) - f.Commission + adj);

                return new ReceiptItemDto
                {
                    OrderCode = order?.OrderCode ?? "",
                    CustomerName = order?.CustomerName ?? "",
                    CustomerPhone = order?.CustomerPhone ?? "",
                    ServicesRequested = order?.OrderItems != null ? string.Join(", ", order.OrderItems.Where(oi => oi.CompanyService != null).Select(oi => oi.CompanyService.ServiceName)) : "",
                    ServiceFee = f.ServiceFee,
                    DeliveryFee = f.DeliveryFee,
                    Commission = f.Commission,
                    CollectedAmount = finalCollected,
                    TotalCalculated = totalCalc,
                    AssignedEmployees = order?.OrderEmployees != null 
                        ? string.Join(", ", order.OrderEmployees.Where(oe => oe.Employee != null).Select(e => $"{e.Employee.FirstName} {e.Employee.LastName}".Trim()))
                        : "",
                    ExtraFeeAmount = f.ExtraFeeAmount,
                    ExtraFeeType = f.ExtraFeeType
                };
            }).ToList()
        });

        return Ok(new Injaz.Application.DTOs.PagedResult<SettlementBatchDto>
        {
            Items = dtos,
            TotalCount = totalCount,
            CurrentPage = page,
            TotalPages = (int)System.Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    [HttpGet("tenant/settlements/log")]
    [Authorize(Roles = "CompanyAdmin, CompanyUser")]
    public async Task<IActionResult> GetTenantSettlementLog([FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string? searchTerm = null, [FromQuery] DateTime? startDate = null, [FromQuery] DateTime? endDate = null)
    {
        var companyIdClaim = User.FindFirst("CompanyId")?.Value;
        if (!long.TryParse(companyIdClaim, out long currentCompanyId))
        {
            return Unauthorized(new { Message = "Company context not found." });
        }

        var query = _dbContext.SettlementBatches
            .Include(b => b.TenantFinancialRecords)
            .Where(b => b.EntityType == "Tenant" && b.EntityId == currentCompanyId)
            .AsQueryable();

        if (!string.IsNullOrEmpty(searchTerm))
        {
            var term = searchTerm.ToLower();
            var matchingOrderIds = _dbContext.Orders.Where(o => o.OrderCode.ToLower().Contains(term)).Select(o => o.Id).ToList();

            query = query.Where(b => 
                b.TenantFinancialRecords.Any(f => matchingOrderIds.Contains(f.OrderId)) ||
                (b.ReferenceNumber != null && b.ReferenceNumber.ToLower().Contains(term))
            );
        }

        if (startDate.HasValue)
        {
            query = query.Where(b => b.CreatedAt >= startDate.Value);
        }

        if (endDate.HasValue)
        {
            var endOfDay = endDate.Value.AddDays(1).AddTicks(-1);
            query = query.Where(b => b.CreatedAt <= endOfDay);
        }

        var totalCount = await query.CountAsync();

        var batches = await query
            .OrderByDescending(b => b.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var tenantIds = new System.Collections.Generic.List<long> { currentCompanyId };
        var tenants = await _dbContext.Companies.Where(c => tenantIds.Contains(c.Id)).ToDictionaryAsync(c => c.Id, c => c.Name);

        var orderIds = batches.SelectMany(b => b.TenantFinancialRecords.Select(f => f.OrderId)).Distinct().ToList();
        var orders = await _dbContext.Orders
            .Include(o => o.OrderItems).ThenInclude(oi => oi.CompanyService)
            .Include(o => o.OrderEmployees).ThenInclude(oe => oe.Employee)
            .Where(o => orderIds.Contains(o.Id))
            .ToDictionaryAsync(o => o.Id);

        var dtos = batches.Select(b => new SettlementBatchDto
        {
            Id = b.Id,
            EntityType = b.EntityType,
            EntityId = b.EntityId,
            TotalAmount = b.TotalAmount,
            PaymentMethod = b.PaymentMethod,
            ProcessedByUserId = b.ProcessedByUserId,
            CreatedAt = b.CreatedAt,
            ReferenceNumber = b.ReferenceNumber,
            EntityName = tenants.ContainsKey(b.EntityId) ? tenants[b.EntityId] : "Unknown",
            Items = b.TenantFinancialRecords.Select(f => {
                var order = orders.ContainsKey(f.OrderId) ? orders[f.OrderId] : null;
                
                decimal adj = f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Addition ? f.ExtraFeeAmount :
                              f.ExtraFeeType == Injaz.Domain.Enums.FinancialAdjustmentType.Deduction ? -f.ExtraFeeAmount : 0;
                
                decimal baseExpected = order?.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice ? f.ServiceFee : (f.ServiceFee + f.DeliveryFee);
                decimal finalCollected = baseExpected + adj;
                
                decimal totalCalc = ((order?.DeliveryFeeStrategy == Injaz.Domain.Enums.DeliveryFeeStrategy.IncludedInServicePrice ? (f.ServiceFee - f.DeliveryFee) : f.ServiceFee) - f.Commission + adj);

                return new ReceiptItemDto
                {
                    OrderCode = order?.OrderCode ?? "",
                    CustomerName = order?.CustomerName ?? "",
                    CustomerPhone = order?.CustomerPhone ?? "",
                    ServicesRequested = order?.OrderItems != null ? string.Join(", ", order.OrderItems.Where(oi => oi.CompanyService != null).Select(oi => oi.CompanyService.ServiceName)) : "",
                    ServiceFee = f.ServiceFee,
                    DeliveryFee = f.DeliveryFee,
                    Commission = f.Commission,
                    CollectedAmount = finalCollected,
                    TotalCalculated = totalCalc,
                    AssignedEmployees = order?.OrderEmployees != null 
                        ? string.Join(", ", order.OrderEmployees.Where(oe => oe.Employee != null).Select(e => $"{e.Employee.FirstName} {e.Employee.LastName}".Trim()))
                        : "",
                    ExtraFeeAmount = f.ExtraFeeAmount,
                    ExtraFeeType = f.ExtraFeeType
                };
            }).ToList()
        });

        return Ok(new Injaz.Application.DTOs.PagedResult<SettlementBatchDto>
        {
            Items = dtos,
            TotalCount = totalCount,
            CurrentPage = page,
            TotalPages = (int)System.Math.Ceiling(totalCount / (double)pageSize)
        });
    }
}
