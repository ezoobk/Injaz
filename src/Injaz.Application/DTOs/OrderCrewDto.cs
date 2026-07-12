namespace Injaz.Application.DTOs;

public class OrderCrewDto
{
    public long EmployeeId { get; set; }
    public required string Name { get; set; }
    public required string PhoneNumber { get; set; }
    public required string EmployeeAddressUrl { get; set; }
}
