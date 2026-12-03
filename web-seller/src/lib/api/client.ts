import { logger } from '@/shared/utils/logger';
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'seller' | 'admin';
}

export interface Session {
  user: User & {
    accessToken: string;
  };
}

/**
 * API Client utility for making requests to the backend
 * Used primarily in server actions and services
 */
export const apiClient = {
  async get<T>(url: string, token?: string): Promise<T> {
    logger.debug('[🔐 API Client Seller] GET', url, {
      hasToken: !!token,
      tokenPreview: token ? token.substring(0, 50) + '...' : 'NO TOKEN',
      tokenLength: token ? token.length : 0,
    });
    
    const response = await fetch(url, {
      method: 'GET',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    });
    
    if (!response.ok) {
      console.error('[❌ API Client Seller] Error GET', url, {
        status: response.status,
        hasToken: !!token,
      });
      throw new Error(`API Error: ${response.status}`);
    }
    return response.json();
  },

  async post<T>(url: string, data: unknown, token?: string): Promise<T> {
    logger.debug('[🔐 API Client Seller] POST', url, {
      hasToken: !!token,
      tokenPreview: token ? token.substring(0, 50) + '...' : 'NO TOKEN',
    });
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      console.error('[❌ API Client Seller] Error POST', url, response.status);
      throw new Error(`API Error: ${response.status}`);
    }
    return response.json();
  },

  async put<T>(url: string, data: unknown, token?: string): Promise<T> {
    logger.debug('[🔐 API Client Seller] PUT', url, {
      hasToken: !!token,
      tokenPreview: token ? token.substring(0, 50) + '...' : 'NO TOKEN',
    });
    
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      console.error('[❌ API Client Seller] Error PUT', url, response.status);
      throw new Error(`API Error: ${response.status}`);
    }
    return response.json();
  },

  async delete<T>(url: string, token?: string): Promise<T> {
    logger.debug('[🔐 API Client Seller] DELETE', url, {
      hasToken: !!token,
      tokenPreview: token ? token.substring(0, 50) + '...' : 'NO TOKEN',
    });
    
    const response = await fetch(url, {
      method: 'DELETE',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    });
    
    if (!response.ok) {
      console.error('[❌ API Client Seller] Error DELETE', url, response.status);
      throw new Error(`API Error: ${response.status}`);
    }
    return response.json();
  },
};
