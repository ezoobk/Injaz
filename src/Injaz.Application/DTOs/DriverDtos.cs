using System;

namespace Injaz.Application.DTOs;

public class DriverDto
{
    public long Id { get; set; }
    public string DriverCode { get; set; }
    public long UserId { get; set; }
    public string CarPlate { get; set; }
    public string CarType { get; set; }
    public int NumberOfPassengers { get; set; }
    public DateTime StartedAt { get; set; }
    public bool IsActive { get; set; }
}

public class CreateDriverDto
{
    public long UserId { get; set; }
    public string CarPlate { get; set; }
    public string CarType { get; set; }
    public int NumberOfPassengers { get; set; }
    public DateTime StartedAt { get; set; }
    public bool IsActive { get; set; }
}

public class UpdateDriverDto
{
    public string CarPlate { get; set; }
    public string CarType { get; set; }
    public int NumberOfPassengers { get; set; }
    public bool IsActive { get; set; }
}
