using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Application.DTOs;

namespace Injaz.Application.Services;

public interface IUserService
{
    Task<PagedResult<UserResponseDto>> GetUsersAsync(int page, int pageSize, string? filterContext, long? tenantId, string currentUserRole, long? currentUserCompanyId);
    Task<UserResponseDto?> GetUserByIdAsync(long id);
    Task<UserResponseDto> CreateUserAsync(CreateUserRequestDto request);
    Task<UserResponseDto> UpdateUserAsync(long id, UpdateUserRequestDto request);
    Task DeleteUserAsync(long id);
}
