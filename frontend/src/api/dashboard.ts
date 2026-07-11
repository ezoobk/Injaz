import api from './axios';
import type { OrderDto } from '../types/order';

export interface DashboardStatsDto {
    ordersToday: number;
    activeEntities: number;
    monthlyRevenue: number;
    pendingSettlements: number;
}

export interface ChartDataDto {
    label: string;
    value: number;
}

export interface DashboardResponseDto {
    kpis: DashboardStatsDto;
    orderTrends: ChartDataDto[];
    recentOrders: OrderDto[];
}

export const getDashboardSummary = async (): Promise<DashboardResponseDto> => {
    const response = await api.get('/Dashboard/summary');
    return response.data;
};
