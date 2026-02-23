import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '@lib/apiClient';

interface AuthState {
  token: string | null;
  setToken: (token: string | null) => void;
  loadToken: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  setToken: (token) => {
    set({ token });
    if (token) {
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      AsyncStorage.setItem('token', token);
    } else {
      delete apiClient.defaults.headers.common['Authorization'];
      AsyncStorage.removeItem('token');
    }
  },
  loadToken: async () => {
    if (__DEV__) {
      // In development force-clear any stored token so Login screen always shows
      await AsyncStorage.removeItem('token');
      set({ token: null });
      delete apiClient.defaults.headers.common['Authorization'];
      return;
    }

    const stored = await AsyncStorage.getItem('token');
    if (stored) {
      set({ token: stored });
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${stored}`;
    }
  },
}));

