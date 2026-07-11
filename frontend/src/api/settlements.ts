import api from './axios';

export interface UnsettledFinancialRecord {
  id: number;
  orderId: number;
  companyId: number;
  driverId: number | null;
  driverName?: string;
  serviceFee: number;
  extraFees: number | null;
  collectedAmount: number | null;
  deliveryFee: number;
  commission: number;
  paymentMethod: number;
  customerPaid: boolean;
  isCompanyPaid: boolean;
  isDriverPaid: boolean;
  orderCode: string;
  customerName: string;
  orderDate: string;
  deliveryFeeStrategy: number;
  extraFeeAmount: number;
  extraFeeType: number;
}

export interface DriverBalance {
  driverId: number;
  driverName?: string;
  totalAmount: number;
  unsettledCount: number;
}

export interface TenantBalance {
  companyId: number;
  totalPayout: number;
  unsettledCount: number;
}

export const getDriverBalances = async (): Promise<DriverBalance[]> => {
  const response = await api.get('/Financials/balances/drivers');
  return response.data;
};

// Helper to calculate what platform owes tenant
export const getTenantBalances = async (): Promise<TenantBalance[]> => {
  const response = await api.get('/Financials/balances/tenants');
  return response.data;
};

export const getUnsettledForDriver = async (driverId: number): Promise<UnsettledFinancialRecord[]> => {
  const response = await api.get(`/Financials/unsettled/driver/${driverId}`);
  return response.data;
};

export const getUnsettledForTenant = async (companyId: number): Promise<UnsettledFinancialRecord[]> => {
  const response = await api.get(`/Financials/unsettled/tenant/${companyId}`);
  return response.data;
};

export const settleDriverRecords = async (recordIds: number[]): Promise<any> => {
  const response = await api.post('/Financials/settle/driver', { financialRecordIds: recordIds });
  return response.data;
};

export const settleTenantRecords = async (recordIds: number[]): Promise<any> => {
  const response = await api.post('/Financials/settle/tenant', { financialRecordIds: recordIds });
  return response.data;
};

export const getSettledLogs = async (page: number, pageSize: number, searchTerm: string, startDate?: string, endDate?: string): Promise<any> => {
  const response = await api.get('/Financials/settlements/log', {
    params: { page, pageSize, searchTerm: searchTerm || undefined, startDate: startDate || undefined, endDate: endDate || undefined }
  });
  return response.data;
};

export const getTenantSettledLogs = async (page: number, pageSize: number, searchTerm: string, startDate?: string, endDate?: string): Promise<any> => {
  const response = await api.get('/Financials/tenant/settlements/log', {
    params: { page, pageSize, searchTerm: searchTerm || undefined, startDate: startDate || undefined, endDate: endDate || undefined }
  });
  return response.data;
};

export const retractSettlement = async (recordId: number, type: 'driver' | 'tenant'): Promise<void> => {
  await api.patch(`/Financials/${recordId}/settle`, {
    isDriverPaid: type === 'driver' ? false : undefined,
    isCompanyPaid: type === 'tenant' ? false : undefined,
  });
};
