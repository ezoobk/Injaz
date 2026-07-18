import api from './axios';
import type { CreateOrderDto, OrderDto, OrderStatus, PagedResult, OrderQueryParameters } from '../types/order';

export const getTenantOrders = async (companyId: number, params?: OrderQueryParameters): Promise<PagedResult<OrderDto>> => {
  const response = await api.get(`/Orders/company/${companyId}`, { params });
  return response.data;
};

export const createManualOrder = async (data: CreateOrderDto): Promise<OrderDto> => {
  const payload = { ...data, source: 1 };
  const response = await api.post('/Orders', payload);
  return response.data;
};

export const assignCrew = async (orderId: number, employeeIds: number[], deliveryFee: number, deliveryFeeStrategy: number): Promise<OrderDto> => {
  const response = await api.post(`/Orders/${orderId}/assign-crew`, { employeeIds, deliveryFee, deliveryFeeStrategy });
  return response.data;
};

export const updateOrderStatus = async (
  orderId: number, 
  status: OrderStatus, 
  note?: string, 
  collectedAmount?: number,
  serviceStartsAt?: string,
  serviceEndsAt?: string
): Promise<OrderDto> => {
  const url = note ? `/Orders/${orderId}/status?note=${encodeURIComponent(note)}` : `/Orders/${orderId}/status`;
  const response = await api.patch(url, { status, collectedAmount, serviceStartsAt, serviceEndsAt });
  return response.data;
};
