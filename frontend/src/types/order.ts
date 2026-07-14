export const OrderStatus = {
  Pending: "Pending",
  Confirmed: "Confirmed",
  InProgress: "InProgress",
  Completed: "Completed",
  Cancelled: "Canceled",
} as const;

export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export interface OrderItemDto {
  id: number;
  companyServiceId: number;
  serviceName: string;
  quantity: number;
  price: number;
}

export interface OrderCrewDto {
  employeeId: number;
  name: string;
  phoneNumber: string;
  employeeAddressUrl?: string;
}


export interface CreateOrderDto {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerAddressUrl?: string;
  cityId: number;
  companyId: number;
  source?: number;
  serviceStartsAt: string;
  serviceEndsAt: string;
  note?: string;
  items: OrderItemDto[];
}

export interface OrderDto {
  id: number;
  orderCode: string;
  source?: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerAddressUrl?: string;
  cityId: number;
  companyId: number;
  driverId?: number;
  employeeIds?: number[];
  crew?: OrderCrewDto[];
  status: OrderStatus;
  serviceStartsAt: string;
  serviceEndsAt: string;
  note?: string;
  totalAmount: number;
  deliveryFee: number;
  deliveryFeeStrategy: number;
  items: OrderItemDto[];
  latitude?: number;
  longitude?: number;
  createdAt?: string;
  collectedAmount?: number;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

export interface OrderQueryParameters {
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  status?: string;
}
