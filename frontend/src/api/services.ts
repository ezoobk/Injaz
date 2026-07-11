import api from './axios';
import type { CompanyService, CreateServiceDto, UpdateServiceDto } from '../types/service';

export const getCompanyServices = async (companyId: number): Promise<CompanyService[]> => {
  const response = await api.get(`/Companies/${companyId}/services`);
  return response.data;
};

export const createService = async (companyId: number, data: CreateServiceDto): Promise<CompanyService> => {
  const response = await api.post(`/Companies/${companyId}/services`, data);
  return response.data;
};

export const updateService = async (companyId: number, serviceId: number, data: UpdateServiceDto): Promise<CompanyService> => {
  const response = await api.put(`/Companies/${companyId}/services/${serviceId}`, data);
  return response.data;
};

export const deleteService = async (companyId: number, serviceId: number): Promise<void> => {
  await api.delete(`/Companies/${companyId}/services/${serviceId}`);
};
