import api from './axios';
import { UserRole } from '../types/auth';

export interface UserResponseDto {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: UserRole;
  companyId?: number;
  isActive: boolean;
}

export interface CreateUserRequestDto {
  username: string;
  fullName: string;
  email: string;
  password?: string;
  role: UserRole;
  companyId?: number | null;
}

export interface UpdateUserRequestDto {
  fullName: string;
  email: string;
  role: UserRole;
  companyId?: number | null;
  isActive: boolean;
  newPassword?: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

export const getAllUsers = async (
  page: number = 1,
  pageSize: number = 10,
  filterContext?: 'Global' | 'Tenant' | null,
  tenantId?: number | null
): Promise<PagedResult<UserResponseDto>> => {
  const params: any = { page, pageSize };
  if (filterContext) params.filterContext = filterContext;
  if (tenantId) params.tenantId = tenantId;
  const response = await api.get('/Users', { params });
  return response.data;
};

export const createUser = async (data: CreateUserRequestDto): Promise<UserResponseDto> => {
  const response = await api.post('/Users', data);
  return response.data;
};

export const updateUser = async (userId: number, data: UpdateUserRequestDto): Promise<UserResponseDto> => {
  const response = await api.put(`/Users/${userId}`, data);
  return response.data;
};
