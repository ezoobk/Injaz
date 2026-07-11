namespace Injaz.Application.DTOs;

public class CityDto
{
    public long Id { get; set; }
    public string Name { get; set; }
}

public class CreateCityDto
{
    public string Name { get; set; }
}
