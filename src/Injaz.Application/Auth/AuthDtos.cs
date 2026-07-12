using Injaz.Domain.Enums;

namespace Injaz.Application.Auth;

public class LoginRequestDto
{
    public required string Username { get; set; }
    public required string Password { get; set; }
}

public class AuthResponseDto
{
    public required string Token { get; set; }
    public required string Username { get; set; }
    public required string FullName { get; set; }
    public UserRole Role { get; set; }
    public long? CompanyId { get; set; }
}
