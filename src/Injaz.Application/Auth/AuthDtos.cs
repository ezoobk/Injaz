using Injaz.Domain.Enums;

namespace Injaz.Application.Auth;

public class LoginRequestDto
{
    public string Username { get; set; }
    public string Password { get; set; }
}

public class AuthResponseDto
{
    public string Token { get; set; }
    public string Username { get; set; }
    public string FullName { get; set; }
    public UserRole Role { get; set; }
    public long? CompanyId { get; set; }
}
