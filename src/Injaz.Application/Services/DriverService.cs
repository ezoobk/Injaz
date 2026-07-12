using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.Common.Interfaces;
using Injaz.Application.DTOs;
using Injaz.Domain.Entities;

namespace Injaz.Application.Services;

public interface IDriverService
{
    Task<DriverDto?> GetByIdAsync(long id);
    Task<IEnumerable<DriverDto>> GetAllAsync();
    Task<DriverDto> CreateAsync(CreateDriverDto dto);
    Task<DriverDto> UpdateAsync(long id, UpdateDriverDto dto);
    Task DeleteAsync(long id);
}

public class DriverService : IDriverService
{
    private readonly IDriverRepository _repository;

    public DriverService(IDriverRepository repository)
    {
        _repository = repository;
    }

    public async Task<DriverDto?> GetByIdAsync(long id)
    {
        var driver = await _repository.GetByIdAsync(id);
        return driver == null ? null : MapToDto(driver);
    }

    public async Task<IEnumerable<DriverDto>> GetAllAsync()
    {
        var drivers = await _repository.GetAllAsync();
        return drivers.Select(MapToDto);
    }

    public async Task<DriverDto> CreateAsync(CreateDriverDto dto)
    {
        var driver = new Driver
        {
            DriverCode = Guid.NewGuid().ToString("N").Substring(0, 6).ToUpper(),
            UserId = dto.UserId,
            CarPlate = dto.CarPlate,
            CarType = dto.CarType,
            NumberOfPassengers = dto.NumberOfPassengers,
            StartedAt = dto.StartedAt,
            IsActive = dto.IsActive
        };
        var created = await _repository.AddAsync(driver);
        return MapToDto(created);
    }

    public async Task<DriverDto> UpdateAsync(long id, UpdateDriverDto dto)
    {
        var driver = await _repository.GetByIdAsync(id);
        if (driver == null) throw new Exception("Driver not found");

        driver.CarPlate = dto.CarPlate;
        driver.CarType = dto.CarType;
        driver.NumberOfPassengers = dto.NumberOfPassengers;
        driver.IsActive = dto.IsActive;

        await _repository.UpdateAsync(driver);
        return MapToDto(driver);
    }

    public async Task DeleteAsync(long id)
    {
        var driver = await _repository.GetByIdAsync(id);
        if (driver != null)
        {
            await _repository.DeleteAsync(driver);
        }
    }

    private DriverDto MapToDto(Driver driver)
    {
        return new DriverDto
        {
            Id = driver.Id,
            DriverCode = driver.DriverCode,
            UserId = driver.UserId,
            CarPlate = driver.CarPlate,
            CarType = driver.CarType,
            NumberOfPassengers = driver.NumberOfPassengers,
            StartedAt = driver.StartedAt,
            IsActive = driver.IsActive
        };
    }
}
