using Injaz.Domain.Enums;

namespace Injaz.Application.DTOs;

public class CreateUserRequestDto
{
    public required string Username { get; set; }
    public required string FullName { get; set; }
    public required string Email { get; set; }
    public required string Password { get; set; }
    public UserRole Role { get; set; }
    public long? CompanyId { get; set; }
}

public class UpdateUserRequestDto
{
    public required string FullName { get; set; }
    public required string Email { get; set; }
    public UserRole Role { get; set; }
    public long? CompanyId { get; set; }
    public bool IsActive { get; set; }
    public string? NewPassword { get; set; }
}

public class UserResponseDto
{
    public long Id { get; set; }
    public required string Username { get; set; }
    public required string FullName { get; set; }
    public required string Email { get; set; }
    public UserRole Role { get; set; }
    public long? CompanyId { get; set; }
    public bool IsActive { get; set; }
}
