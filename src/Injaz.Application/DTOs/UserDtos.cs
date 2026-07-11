using Injaz.Domain.Enums;

namespace Injaz.Application.DTOs;

public class CreateUserRequestDto
{
    public string Username { get; set; }
    public string FullName { get; set; }
    public string Email { get; set; }
    public string Password { get; set; }
    public UserRole Role { get; set; }
    public long? CompanyId { get; set; }
}

public class UpdateUserRequestDto
{
    public string FullName { get; set; }
    public string Email { get; set; }
    public UserRole Role { get; set; }
    public long? CompanyId { get; set; }
    public bool IsActive { get; set; }
    public string? NewPassword { get; set; }
}

public class UserResponseDto
{
    public long Id { get; set; }
    public string Username { get; set; }
    public string FullName { get; set; }
    public string Email { get; set; }
    public UserRole Role { get; set; }
    public long? CompanyId { get; set; }
    public bool IsActive { get; set; }
}
