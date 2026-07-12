namespace Injaz.Application.DTOs;

public class CityDto
{
    public long Id { get; set; }
    public required string Name { get; set; }
}

public class CreateCityDto
{
    public required string Name { get; set; }
}
