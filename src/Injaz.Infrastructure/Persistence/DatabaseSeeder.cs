using System;
using System.Threading.Tasks;
using Injaz.Domain.Entities;
using Injaz.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Injaz.Infrastructure.Persistence
{
    public static class DatabaseSeeder
    {
        public static async Task SeedSuperAdminAsync(IServiceProvider serviceProvider)
        {
            using var scope = serviceProvider.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<InjazDbContext>();
            
            // Ensure database is created/migrated
            await context.Database.MigrateAsync();

            if (!await context.Users.AnyAsync(u => u.Role == UserRole.SuperAdmin))
            {
                var superAdmin = new User
                {
                    Username = "superadmin",
                    FullName = "System Administrator",
                    Email = "admin@injaz.ly",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("InjazAdmin2026!"),
                    Role = UserRole.SuperAdmin,
                    IsActive = true,
                    MustChangePassword = false,
                    CreatedAt = DateTime.UtcNow
                };

                context.Users.Add(superAdmin);
                await context.SaveChangesAsync();
            }

            var admin = await context.Users.FirstOrDefaultAsync(u => u.Username == "admin");
            if (admin == null)
            {
                admin = new User
                {
                    Username = "admin",
                    FullName = "Admin User",
                    Email = "admin@injaz.ly",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("123"),
                    Role = UserRole.SuperAdmin,
                    IsActive = true,
                    MustChangePassword = false,
                    CreatedAt = DateTime.UtcNow
                };
                context.Users.Add(admin);
            }
            else
            {
                admin.PasswordHash = BCrypt.Net.BCrypt.HashPassword("123");
                admin.Role = UserRole.SuperAdmin;
                admin.IsActive = true;
            }
            await context.SaveChangesAsync();
        }
    }
}
