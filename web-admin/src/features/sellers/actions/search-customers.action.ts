'use server';

import { authorizationHeaders } from '@/lib/auth/server-auth';
export interface SearchCustomerResult {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  assignedSeller?: {
    id: string;
    fullName: string;
  };
}

const BACKEND_API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export async function searchCustomersAction(
  searchQuery: string,
  limit: number = 20
): Promise<SearchCustomerResult[]> {
  try {
    const params = new URLSearchParams();
    params.append('search', searchQuery);
    params.append('limit', limit.toString());

    const response = await fetch(`${BACKEND_API_URL}/customers?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch customers: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Handle both paginated and direct array responses
    const customers = Array.isArray(data) ? data : data.data || [];
    
    return customers.map((customer: any) => ({
      id: customer.id,
      name: customer.name || customer.fullName || 'Unknown',
      email: customer.email,
      phone: customer.phone,
      assignedSeller: customer.assignedSeller
        ? {
            id: customer.assignedSeller.id,
            fullName: customer.assignedSeller.fullName,
          }
        : undefined,
    }));
  } catch (error) {
    console.error('Error searching customers:', error);
    return [];
  }
}
