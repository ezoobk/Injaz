using System;
using System.Collections.Generic;
using Injaz.Domain.Common;
using Injaz.Domain.Enums;

namespace Injaz.Domain.Entities;

public class Order : SoftDeleteEntity 
{
    public string OrderCode { get; set; }
    public OrderSource Source { get; set; } = OrderSource.Manual;
    public int CompanyOrderSequence { get; set; }
    public string CustomerName { get; set; }
    public string CustomerPhone { get; set; } 
    public string CustomerAddress { get; set; }
    public string CustomerAddressUrl { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public long CityId { get; set; }
    
    public DateTime ServiceStartsAt { get; set; }
    public DateTime ServiceEndsAt { get; set; }
    
    public long? DriverId { get; set; } 
    public long CompanyId { get; set; }
    
    public OrderStatus Status { get; set; } 
    public string Note { get; set; }
    
    public decimal DeliveryFee { get; set; } = 0;
    public DeliveryFeeStrategy DeliveryFeeStrategy { get; set; } = DeliveryFeeStrategy.IncludedInServicePrice;
    
    public virtual ICollection<OrderItem> OrderItems { get; set; }
    public virtual ICollection<OrderEmployee> OrderEmployees { get; set; }
}
