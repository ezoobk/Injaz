using System;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Domain.Entities;

namespace Injaz.Application.Services;

public interface IOrderFinancialInfoService
{
    Task<OrderFinancialInfoDto?> GetByOrderIdAsync(long orderId);
    Task<OrderFinancialInfoDto> CreateAsync(long orderId, long companyId, CreateOrderFinancialInfoDto dto);
}

public class OrderFinancialInfoService : IOrderFinancialInfoService
{
    private readonly IOrderFinancialInfoRepository _repository;

    public OrderFinancialInfoService(IOrderFinancialInfoRepository repository)
    {
        _repository = repository;
    }

    public async Task<OrderFinancialInfoDto?> GetByOrderIdAsync(long orderId)
    {
        var info = await _repository.GetByOrderIdAsync(orderId);
        return info == null ? null : MapToDto(info);
    }

    public async Task<OrderFinancialInfoDto> CreateAsync(long orderId, long companyId, CreateOrderFinancialInfoDto dto)
    {
        var existing = await _repository.GetByOrderIdAsync(orderId);
        if (existing != null) throw new Exception("Financial info already exists for this order.");

        var info = new OrderFinancialInfo
        {
            OrderId = orderId,
            CompanyId = companyId,
            ServiceFee = dto.ServiceFee,
            ExtraFees = dto.ExtraFees,
            DeliveryFee = dto.DeliveryFee,
            Commission = dto.Commission,
            PaymentMethod = dto.PaymentMethod,
            CustomerPaid = dto.CustomerPaid,
            IsCompanyPaid = dto.IsCompanyPaid,
            IsDriverPaid = dto.IsDriverPaid,
            CollectedAmount = dto.CustomerPaid ? (dto.ServiceFee + (dto.ExtraFees ?? 0) + dto.DeliveryFee) : null
        };

        var created = await _repository.AddAsync(info);
        return MapToDto(created);
    }

    private OrderFinancialInfoDto MapToDto(OrderFinancialInfo info)
    {
        return new OrderFinancialInfoDto
        {
            Id = info.Id,
            OrderId = info.OrderId,
            CompanyId = info.CompanyId,
            ServiceFee = info.ServiceFee,
            ExtraFees = info.ExtraFees,
            CollectedAmount = info.CollectedAmount,
            DeliveryFee = info.DeliveryFee,
            Commission = info.Commission,
            PaymentMethod = info.PaymentMethod,
            CustomerPaid = info.CustomerPaid,
            IsCompanyPaid = info.IsCompanyPaid,
            IsDriverPaid = info.IsDriverPaid,
            ExtraFeeAmount = info.ExtraFeeAmount,
            ExtraFeeType = info.ExtraFeeType,
            AdjustmentReason = info.AdjustmentReason
        };
    }
}
