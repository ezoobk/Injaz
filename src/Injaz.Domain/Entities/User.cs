using System;
using Injaz.Domain.Common;
using Injaz.Domain.Enums;

namespace Injaz.Domain.Entities
{
    public class User : SoftDeleteEntity
    {
        public required string Username { get; set; }
        public required string FullName { get; set; }
        public required string Email { get; set; }
        public required string PasswordHash { get; set; }
        public bool IsActive { get; set; }
        public bool MustChangePassword { get; set; }
        public DateTime? LastLoginAt { get; set; }
        public UserRole Role { get; set; }
        public long? CompanyId { get; set; } 
        public string? PhoneNumber { get; set; }
    }
}
