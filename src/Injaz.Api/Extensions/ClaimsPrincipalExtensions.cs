using System.Security.Claims;

namespace Injaz.Api.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static long? GetCompanyId(this ClaimsPrincipal principal)
    {
        var claim = principal.FindFirst("CompanyId");
        if (claim != null && long.TryParse(claim.Value, out var companyId))
        {
            return companyId;
        }
        return null;
    }

    public static long? GetUserId(this ClaimsPrincipal principal)
    {
        var claim = principal.FindFirst(ClaimTypes.NameIdentifier);
        if (claim != null && long.TryParse(claim.Value, out var userId))
        {
            return userId;
        }
        return null;
    }

    public static bool IsSuperAdmin(this ClaimsPrincipal principal)
    {
        return principal.IsInRole("SuperAdmin");
    }

    public static bool HasAccessToCompany(this ClaimsPrincipal principal, long requestedCompanyId)
    {
        if (principal.IsSuperAdmin()) return true;

        var userCompanyId = principal.GetCompanyId();
        return userCompanyId.HasValue && userCompanyId.Value == requestedCompanyId;
    }
}
