import api from './axios';
import type { PagedResult } from '../types/order';

export interface OrderFinancialInfoDto {
    id: number;
    orderId: number;
    companyId: number;
    serviceFee: number;
    extraFees: number | null;
    collectedAmount: number | null;
    deliveryFee: number;
    commission: number;
    paymentMethod: number; // Enum
    customerPaid: boolean;
    isCompanyPaid: boolean;
    isDriverPaid: boolean;
    orderCode?: string;
    expectedTotal: number;
    customerName?: string;
    driverId?: number | null;
}

export interface GlobalFinancialKpiDto {
    totalPlatformRevenue: number;
    totalOwedToCompanies: number;
    totalOwedToDrivers: number;
}

export interface CompanyFinancialKpiDto {
    totalRevenue: number;
    netEarnings: number;
    pendingPayouts: number;
}

export interface DriverFinancialKpiDto {
    totalEarned: number;
    pendingPayouts: number;
}

export interface FinancialQueryParameters {
    pageNumber?: number;
    pageSize?: number;
    searchTerm?: string;
    isSettled?: boolean;
    tenantId?: number;
    settlementStatus?: string;
}

export const getGlobalKPIs = async (): Promise<GlobalFinancialKpiDto> => {
    const response = await api.get('/Financials/kpis/global');
    return response.data;
};

export const getTenantKPIs = async (companyId: number): Promise<CompanyFinancialKpiDto> => {
    const response = await api.get(`/Financials/kpis/company/${companyId}`);
    return response.data;
};

export const getDriverKPIs = async (): Promise<DriverFinancialKpiDto> => {
    const response = await api.get('/Financials/kpis/driver');
    return response.data;
};

export const getGlobalFinancials = async (params: FinancialQueryParameters): Promise<PagedResult<OrderFinancialInfoDto>> => {
    const response = await api.get('/Financials/global', { params });
    return response.data;
};

export const getTenantFinancials = async (companyId: number, params: FinancialQueryParameters): Promise<PagedResult<OrderFinancialInfoDto>> => {
    const response = await api.get(`/Financials/company/${companyId}`, { params });
    return response.data;
};

export const getDriverFinancials = async (params: FinancialQueryParameters): Promise<PagedResult<OrderFinancialInfoDto>> => {
    const response = await api.get('/Financials/driver', { params });
    return response.data;
};

export const settleAccount = async (id: number, data: { isCompanyPaid?: boolean, isDriverPaid?: boolean, customerPaid?: boolean }): Promise<OrderFinancialInfoDto> => {
    const response = await api.patch(`/Financials/${id}/settle`, data);
    return response.data;
};

export const adjustFinancials = async (orderId: number, data: { amount: number, type: number, reason: string }): Promise<OrderFinancialInfoDto> => {
    const response = await api.patch(`/Financials/${orderId}/adjust`, data);
    return response.data;
};
