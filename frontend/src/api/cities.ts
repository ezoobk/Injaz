import api from './axios';

export interface CityDto {
  id: number;
  name: string;
}

export const getCities = async (): Promise<CityDto[]> => {
  const response = await api.get('/Cities');
  return response.data;
};
