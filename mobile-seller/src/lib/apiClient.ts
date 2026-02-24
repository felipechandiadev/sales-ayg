import axios from 'axios';
import { Platform } from 'react-native';

const defaultBase = process.env.API_BASE_URL || (Platform.OS === 'android' ? 'http://10.0.2.2:3020' : 'http://localhost:3020');

export const apiClient = axios.create({
  baseURL: defaultBase,
  headers: {
    'Content-Type': 'application/json',
  },
});
