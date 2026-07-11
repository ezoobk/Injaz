export interface DriverDto {
  id: number;
  driverCode: string;
  userId: number;
  carPlate: string;
  carType: string;
  numberOfPassengers: number;
  startedAt: string;
  isActive: boolean;
}

export interface CreateDriverDto {
  userId: number;
  carPlate: string;
  carType: string;
  numberOfPassengers: number;
  startedAt: string;
  isActive: boolean;
}

export interface UpdateDriverDto {
  carPlate: string;
  carType: string;
  numberOfPassengers: number;
  isActive: boolean;
}
