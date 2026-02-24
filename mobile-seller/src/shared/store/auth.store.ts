import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '@lib/apiClient';

interface User {
  id: string;
  userName: string;
  mail: string;
  rol: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  setToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  loadToken: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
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
  setUser: (user) => {
    set({ user });
    if (user) {
      AsyncStorage.setItem('user', JSON.stringify(user));
    } else {
      AsyncStorage.removeItem('user');
    }
  },
  loadToken: async () => {
    if (__DEV__) {
      // In development force-clear any stored token so Login screen always shows
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      set({ token: null, user: null });
      delete apiClient.defaults.headers.common['Authorization'];
      return;
    }

    const stored = await AsyncStorage.getItem('token');
    const storedUser = await AsyncStorage.getItem('user');
    if (stored) {
      set({ token: stored });
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${stored}`;
    }
    if (storedUser) {
      set({ user: JSON.parse(storedUser) });
    }
  },
  logout: async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    delete apiClient.defaults.headers.common['Authorization'];
    set({ token: null, user: null });
  },
}));

