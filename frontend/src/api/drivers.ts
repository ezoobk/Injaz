import api from './axios';
import type { DriverDto, CreateDriverDto, UpdateDriverDto } from '../types/driver';

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

export const getAllDrivers = async (page: number = 1, pageSize: number = 10, searchTerm: string = ''): Promise<PagedResult<DriverDto>> => {
  const params: any = { page, pageSize };
  if (searchTerm) params.searchTerm = searchTerm;
  const response = await api.get('/Drivers', { params });
  return response.data;
};

export const getActiveDriversLookup = async (): Promise<DriverDto[]> => {
  const response = await api.get('/Drivers/lookup');
  return response.data;
};

export const createDriver = async (data: CreateDriverDto): Promise<DriverDto> => {
  const response = await api.post('/Drivers', data);
  return response.data;
};

export const updateDriver = async (driverId: number, data: UpdateDriverDto): Promise<DriverDto> => {
  const response = await api.put(`/Drivers/${driverId}`, data);
  return response.data;
};

export const deleteDriver = async (driverId: number): Promise<void> => {
  await api.delete(`/Drivers/${driverId}`);
};
