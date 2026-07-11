import api from './axios';
import type { CompanyEmployee, CreateEmployeeDto, UpdateEmployeeDto } from '../types/employee';

export const getCompanyEmployees = async (companyId: number): Promise<CompanyEmployee[]> => {
  const response = await api.get(`/Companies/${companyId}/employees`);
  return response.data;
};

export const createEmployee = async (companyId: number, data: CreateEmployeeDto): Promise<CompanyEmployee> => {
  const response = await api.post(`/Companies/${companyId}/employees`, data);
  return response.data;
};

export const updateEmployee = async (companyId: number, employeeId: number, data: UpdateEmployeeDto): Promise<CompanyEmployee> => {
  const response = await api.put(`/Companies/${companyId}/employees/${employeeId}`, data);
  return response.data;
};

export const deleteEmployee = async (companyId: number, employeeId: number): Promise<void> => {
  await api.delete(`/Companies/${companyId}/employees/${employeeId}`);
};
