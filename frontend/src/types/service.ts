export const PriceType = {
  Fixed: 1,
  Hourly: 2,
  PerSquareMeter: 3,
  PerRoom: 4,
} as const;

export type PriceType = (typeof PriceType)[keyof typeof PriceType];

export interface CompanyService {
  id: number;
  companyId: number;
  serviceName: string;
  description: string;
  priceType: PriceType;
  price: number;
  isActive: boolean;
}

export interface CreateServiceDto {
  serviceName: string;
  description: string;
  priceType: PriceType;
  price: number;
}

export interface UpdateServiceDto {
  serviceName: string;
  description: string;
  priceType: PriceType;
  price: number;
  isActive: boolean;
}
