using System;
using Injaz.Domain.Common;

namespace Injaz.Domain.Entities;

public class Driver : SoftDeleteEntity 
{
    public required string DriverCode { get; set; }
    public long UserId { get; set; }
    public required string CarPlate { get; set; }
    public required string CarType { get; set; }
    public int NumberOfPassengers { get; set; }
    public DateTime StartedAt { get; set; }
    public bool IsActive { get; set; }
}
