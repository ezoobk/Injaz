export interface CompanyEmployee {
  id: number;
  companyId: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  employeeAddressUrl?: string;
  startedAt: string;
  permitEndAt: string;
  isActive: boolean;
  permitActive: boolean;
}

export interface CreateEmployeeDto {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  employeeAddressUrl?: string;
  startedAt: string;
  permitEndAt: string;
  isActive: boolean;
  permitActive: boolean;
}

export interface UpdateEmployeeDto {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  employeeAddressUrl?: string;
  startedAt: string;
  permitEndAt: string;
  isActive: boolean;
  permitActive: boolean;
}
