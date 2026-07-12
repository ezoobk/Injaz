using System.Collections.Generic;
using System.Threading.Tasks;
using Injaz.Application.DTOs;

namespace Injaz.Application.Services;

public interface ICompanyService
{
    Task<CompanyDto> CreateCompanyAsync(CreateCompanyDto dto);
    Task<CompanyDto?> GetCompanyByIdAsync(long id);
    Task<CompanyDto?> GetCompanyBySlugAsync(string slug);
    Task<System.Collections.Generic.IEnumerable<CompanyDto>> GetAllCompaniesAsync();
    Task<CompanyDto> UpdateCompanyAsync(long id, UpdateCompanyDto dto);
}
