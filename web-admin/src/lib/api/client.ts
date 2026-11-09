import { logger } from '@/shared/utils/logger';
import { resolveAccessToken } from './access-token';
/**
 * API Client centralizado para comunicación con el backend NestJS
 */

const API_BASE_URL =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:3020';

interface RequestOptions extends RequestInit {
  token?: string;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const { token: explicitToken, ...fetchOptions } = options;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(fetchOptions.headers as Record<string, string>),
    };

    // Sin token explícito ni cabecera propia, usa la sesión actual (servidor o navegador).
    const token = headers['Authorization'] ? undefined : (explicitToken ?? (await resolveAccessToken()));

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      logger.debug(`[🔐 API Client] ${fetchOptions.method || 'GET'} ${endpoint}:`, {
        hasToken: !!token,
        tokenPreview: token.substring(0, 50) + '...',
        authHeader: headers['Authorization'].substring(0, 50) + '...',
      });
    } else if (!headers['Authorization']) {
      logger.debug(`[API Client] ${fetchOptions.method || 'GET'} ${endpoint}: sin sesión (endpoint público)`);
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...fetchOptions,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        message: 'Unknown error',
      }));
      console.error(`[❌ API Client] Error ${response.status}:`, error);
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    // 204 No Content (e.g. DELETE) — no body to parse
    if (response.status === 204 || response.headers.get('content-length') === '0') {
      return undefined as unknown as T;
    }

    return response.json();
  }

  async get<T>(endpoint: string, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', token });
  }

  async post<T>(endpoint: string, data: any, token?: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
      token,
    });
  }

  async patch<T>(endpoint: string, data: any, token?: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
      token,
    });
  }

  async delete<T>(endpoint: string, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', token });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
