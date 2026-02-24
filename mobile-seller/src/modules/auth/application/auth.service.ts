import { apiClient } from '@lib/apiClient';

export interface LoginDto {
  username: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  user: {
    id: string;
    userName: string;
    mail: string;
    rol: string;
  };
}

export const authService = {
  async login(dto: LoginDto): Promise<LoginResponse> {
    // Map to backend expected fields: userName and pass
    const backendDto = {
      userName: dto.username,
      pass: dto.password,
    };
    const res = await apiClient.post('/auth/login', backendDto);
    return res.data;
  },
};
