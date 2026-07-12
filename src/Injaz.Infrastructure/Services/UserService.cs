using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Injaz.Application.DTOs;
using Injaz.Application.Services;
using Injaz.Domain.Entities;
using Injaz.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Injaz.Infrastructure.Services;

public class UserService : IUserService
{
    private readonly InjazDbContext _dbContext;

    public UserService(InjazDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<PagedResult<UserResponseDto>> GetUsersAsync(int page, int pageSize, string? filterContext, long? tenantId, string currentUserRole, long? currentUserCompanyId)
    {
        var query = _dbContext.Users.AsQueryable();

        if (currentUserRole == "SuperAdmin")
        {
            if (filterContext == "Global")
            {
                query = query.Where(u => u.Role == Injaz.Domain.Enums.UserRole.SuperAdmin || u.Role == Injaz.Domain.Enums.UserRole.Driver);
            }
            else if (filterContext == "Tenant" && tenantId.HasValue)
            {
                query = query.Where(u => u.CompanyId == tenantId.Value);
            }
        }
        else if (currentUserRole == "CompanyAdmin")
        {
            query = query.Where(u => u.CompanyId == currentUserCompanyId);
        }

        var totalCount = await query.CountAsync();
        var users = await query
            .OrderByDescending(u => u.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResult<UserResponseDto>
        {
            Items = users.Select(MapToDto),
            TotalCount = totalCount,
            TotalPages = (int)Math.Ceiling(totalCount / (double)pageSize),
            CurrentPage = page
        };
    }

    public async Task<UserResponseDto?> GetUserByIdAsync(long id)
    {
        var user = await _dbContext.Users.FindAsync(id);
        return user == null ? null : MapToDto(user);
    }

    public async Task<UserResponseDto> CreateUserAsync(CreateUserRequestDto request)
    {
        var existingUser = await _dbContext.Users.FirstOrDefaultAsync(u => u.Username == request.Username);
        if (existingUser != null)
        {
            throw new Exception("Username already exists");
        }

        if (request.CompanyId.HasValue)
        {
            var company = await _dbContext.Companies.FindAsync(request.CompanyId.Value);
            if (company != null)
            {
                var currentUsersCount = await _dbContext.Users.CountAsync(u => u.CompanyId == request.CompanyId.Value && u.IsActive);
                if (currentUsersCount >= company.AllowedUsers)
                {
                    throw new Exception($"Cannot create user. Tenant limit of {company.AllowedUsers} active users reached.");
                }
            }
        }

        var user = new User
        {
            Username = request.Username,
            FullName = request.FullName,
            Email = request.Email,
            Role = request.Role,
            CompanyId = request.CompanyId,
            IsActive = true,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password)
        };

        _dbContext.Users.Add(user);
        await _dbContext.SaveChangesAsync();

        return MapToDto(user);
    }

    public async Task<UserResponseDto> UpdateUserAsync(long id, UpdateUserRequestDto request)
    {
        var user = await _dbContext.Users.FindAsync(id);
        if (user == null)
        {
            throw new Exception("User not found");
        }

        user.FullName = request.FullName;
        user.Email = request.Email;
        user.Role = request.Role;
        user.CompanyId = request.CompanyId;
        user.IsActive = request.IsActive;

        if (!string.IsNullOrEmpty(request.NewPassword))
        {
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        }

        _dbContext.Users.Update(user);
        await _dbContext.SaveChangesAsync();

        return MapToDto(user);
    }

    public async Task DeleteUserAsync(long id)
    {
        var user = await _dbContext.Users.FindAsync(id);
        if (user != null)
        {
            _dbContext.Users.Remove(user);
            await _dbContext.SaveChangesAsync();
        }
    }

    private UserResponseDto MapToDto(User user)
    {
        return new UserResponseDto
        {
            Id = user.Id,
            Username = user.Username,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role,
            CompanyId = user.CompanyId,
            IsActive = user.IsActive
        };
    }
}
