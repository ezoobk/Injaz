export const UserRole = {
  SuperAdmin: "SuperAdmin",
  CompanyAdmin: "CompanyAdmin",
  CompanyUser: "CompanyUser",
  Driver: "Driver",
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export interface User {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
  companyId?: number;
}

export interface AuthResponse {
  token: string;
  username: string;
  fullName: string;
  role: UserRole;
  companyId?: number;
}

export interface LoginRequest {
  username: string;
  password?: string;
}
