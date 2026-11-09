'use server';

import type { Company, UpdateCompanyDTO } from '../types/company.types';
import { authorizationHeaders } from '@/lib/auth/server-auth';

const BACKEND_API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export async function getCompanyAction(): Promise<Company | null> {
  try {
    const response = await fetch(`${BACKEND_API_URL}/companies`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch company: ${response.statusText}`);
    }

    const data = await response.json();
    // Backend returns array, get first company
    return Array.isArray(data) ? data[0] || null : (data as Company);
  } catch (error) {
    console.error('Error fetching company:', error);
    throw error;
  }
}

export async function updateCompanyAction(companyId: string, data: UpdateCompanyDTO): Promise<Company> {
  try {
    const response = await fetch(`${BACKEND_API_URL}/companies/${companyId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      body: JSON.stringify(data),
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update company');
    }

    return response.json() as Promise<Company>;
  } catch (error) {
    console.error('Error updating company:', error);
    throw error;
  }
}
