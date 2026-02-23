import { apiClient } from '@lib/apiClient';

export interface LoginDto {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
}

export const authService = {
  async login(dto: LoginDto): Promise<LoginResponse> {
    const res = await apiClient.post('/auth/login', dto);
    return res.data;
  },
};
