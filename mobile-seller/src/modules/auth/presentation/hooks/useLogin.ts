import { useMutation } from '@tanstack/react-query';
import { authService, LoginDto, LoginResponse } from '../../application/auth.service';
import { useAuthStore } from '@/shared/store/auth.store';

export function useLogin() {
  const setToken = useAuthStore((s) => s.setToken);
  const setUser = useAuthStore((s) => s.setUser);

  return useMutation<LoginResponse, any, LoginDto>({
    mutationFn: (dto) => authService.login(dto),
    onSuccess: (data) => {
      setToken(data.access_token);
      setUser(data.user);
    },
  });
}
