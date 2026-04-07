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
    const { token, ...fetchOptions } = options;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(fetchOptions.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const fullUrl = `${this.baseUrl}${endpoint}`;
    console.log('[apiClient] request - URL:', fullUrl);
    console.log('[apiClient] request - method:', fetchOptions.method);
    console.log('[apiClient] request - headers:', headers);
    console.log('[apiClient] request - body:', fetchOptions.body);

    const response = await fetch(fullUrl, {
      ...fetchOptions,
      headers,
    });

    console.log('[apiClient] response - status:', response.status);
    console.log('[apiClient] response - ok:', response.ok);

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        message: 'Unknown error',
      }));
      console.error('[apiClient] response - error:', error);
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    console.log('[apiClient] response - data:', data);
    return data;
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
    console.log('[apiClient.patch] Iniciando...');
    console.log('[apiClient.patch] endpoint:', endpoint);
    console.log('[apiClient.patch] data:', data);
    console.log('[apiClient.patch] data toString:', JSON.stringify(data));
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
