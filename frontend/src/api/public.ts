import api from './axios';

export interface PublicServiceDto {
  serviceId: number;
  name: string;
  basePrice: number;
  description: string;
  isCustomTime?: boolean;
}

export interface PublicTenantDto {
  companyName: string;
  slug: string;
  logoUrl: string;
  services: PublicServiceDto[];
}

export interface ServiceSelectionDto {
  serviceId: number;
  quantity: number;
}

export interface CreatePublicOrderDto {
  customerName: string;
  customerPhone: string;
  address: string;
  latitude?: number;
  longitude?: number;
  requestedDate: string;
  selectedServices: ServiceSelectionDto[];
  note?: string;
}

export const getPublicTenant = async (slug: string): Promise<PublicTenantDto> => {
  const response = await api.get(`/Public/tenant/${slug}`);
  return response.data;
};

export const submitPublicOrder = async (slug: string, orderData: CreatePublicOrderDto): Promise<any> => {
  const response = await api.post(`/Public/order/${slug}`, orderData);
  return response.data;
};
