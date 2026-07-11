namespace Injaz.Domain.Enums
{
    public enum UserRole
    {
        SuperAdmin = 1,    // System owner
        CompanyAdmin = 2,  // Tenant owner/manager
        CompanyUser = 3,   // Standard tenant employee (e.g., dispatchers)
        Driver = 4         // Driver using the mobile app
    }
}
