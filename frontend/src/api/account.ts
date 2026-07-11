import api from './axios';

export interface UserProfileDto {
  id: number;
  name: string;
  email: string;
  phoneNumber?: string;
  role: string;
}

export interface UpdateProfileDto {
  name: string;
  phoneNumber?: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export const getMyProfile = async (): Promise<UserProfileDto> => {
  const response = await api.get('/Account/me');
  return response.data;
};

export const updateProfile = async (data: UpdateProfileDto): Promise<{ message: string }> => {
  const response = await api.put('/Account/profile', data);
  return response.data;
};

export const changePassword = async (data: ChangePasswordDto): Promise<{ message: string }> => {
  const response = await api.post('/Account/change-password', data);
  return response.data;
};
