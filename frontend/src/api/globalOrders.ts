import api from './axios';
import type { OrderDto, PagedResult, OrderQueryParameters } from '../types/order';

export const getAllGlobalOrders = async (params?: OrderQueryParameters): Promise<PagedResult<OrderDto>> => {
  const response = await api.get('/Orders', { params });
  return response.data;
};

export const assignDriver = async (orderId: number, driverId: number, deliveryFee?: number, deliveryFeeStrategy?: number): Promise<OrderDto> => {
  const payload: any = { driverId };
  if (deliveryFee !== undefined) payload.deliveryFee = deliveryFee;
  if (deliveryFeeStrategy !== undefined) payload.deliveryFeeStrategy = deliveryFeeStrategy;
  
  const response = await api.post(`/Orders/${orderId}/assign-driver`, payload);
  return response.data;
};

export const overrideDeliveryPricing = async (orderId: number, data: { deliveryFee: number, deliveryFeeStrategy: number }): Promise<OrderDto> => {
  const response = await api.patch(`/Orders/${orderId}/override-delivery`, data);
  return response.data;
};

export const forceEditFinancials = async (orderId: number, data: { serviceFee: number, deliveryFee: number }): Promise<OrderDto> => {
  const response = await api.patch(`/Orders/${orderId}/force-edit-financials`, data);
  return response.data;
};
