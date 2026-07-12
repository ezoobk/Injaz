namespace Injaz.Application.Interfaces
{
    public interface ICurrentUserService
    {
        long? UserId { get; }
        long? CompanyId { get; }
        string? Role { get; }
        bool IsAuthenticated { get; }
    }
}
