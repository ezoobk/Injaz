import api from './axios';

export interface CompanyDto {
  id: number;
  name: string;
  tenantSlug: string;
  allowedUsers: number;
  allowedEmployees: number;
  subscriptionStartAt: string;
  subscriptionEndAt: string;
  isActive: boolean;
  isSubscriptionActive: boolean;
  commissionType: number;
  commissionValue: number;
}

export interface CreateCompanyDto {
  name: string;
  tenantSlug: string;
  allowedUsers: number;
  allowedEmployees: number;
  subscriptionStartAt: string;
  subscriptionEndAt: string;
  isActive: boolean;
  isSubscriptionActive: boolean;
  commissionType: number;
  commissionValue: number;
}

export interface UpdateCompanyDto {
  name: string;
  tenantSlug: string;
  allowedUsers: number;
  allowedEmployees: number;
  subscriptionStartAt: string;
  subscriptionEndAt: string;
  isActive: boolean;
  isSubscriptionActive: boolean;
  commissionType: number;
  commissionValue: number;
}

export const getAllCompanies = async (page = 1, pageSize = 10, searchTerm = '', isActive: boolean | null = null, isSubscribed: boolean | null = null): Promise<any> => {
  const params: any = { page, pageSize };
  if (searchTerm) params.searchTerm = searchTerm;
  if (isActive !== null) params.isActive = isActive;
  if (isSubscribed !== null) params.isSubscribed = isSubscribed;
  
  const response = await api.get('/Companies', { params });
  return response.data;
};

export const createCompany = async (data: CreateCompanyDto): Promise<CompanyDto> => {
  const response = await api.post('/Companies', data);
  return response.data;
};

export const updateCompany = async (companyId: number, data: UpdateCompanyDto): Promise<CompanyDto> => {
  const response = await api.put(`/Companies/${companyId}`, data);
  return response.data;
};
