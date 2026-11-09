'use server';

import { getSession } from '@/lib/auth/get-session';
import { logger } from '@/shared/utils/logger';

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:3020';

export interface ClienteBasico {
  id: string;
  nombre: string;
  email?: string;
  telefono?: string;
  rutEmpresa?: string;
  deuda?: number;
}

/**
 * Obtiene la lista de clientes del backend
 * Esta acción corre en el servidor directamente sin exponer la API
 */
export async function getClientesAction(): Promise<ClienteBasico[]> {
  try {
    const session = await getSession();
    
    if (!session?.user?.accessToken) {
      console.error('No authentication token available');
      return [];
    }

    const response = await fetch(`${BACKEND_API_URL}/customers`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.user.accessToken}`,
      },
      cache: 'no-store', // No cachear para siempre obtener datos frescos
    });

    if (!response.ok) {
      console.error(`Error fetching clientes: ${response.status} ${response.statusText}`);
      return [];
    }

    const data = await response.json();
    logger.debug('[getClientesAction] Raw response:', data);

    // Backend might return { data: [...] } or just [...]
    let customersArray: any[] = [];
    
    if (Array.isArray(data)) {
      // If response is directly an array
      customersArray = data;
    } else if (data && typeof data === 'object' && Array.isArray(data.data)) {
      // If response has a 'data' property with array
      customersArray = data.data;
    } else if (data && typeof data === 'object' && Array.isArray(data.customers)) {
      // If response has a 'customers' property with array
      customersArray = data.customers;
    } else {
      console.warn('[getClientesAction] Unexpected response structure:', data);
      return [];
    }

    logger.debug('[getClientesAction] Extracted clientes:', customersArray.length);

    // Mapear la estructura del backend al formato esperado por el frontend
    return customersArray.map((customer: any) => ({
      id: customer.id,
      nombre: customer.person?.businessName || `${customer.person?.firstName ?? ''} ${customer.person?.lastName ?? ''}`.trim() || 'Sin nombre',
      email: customer.person?.email,
      telefono: customer.person?.phone,
      rutEmpresa: customer.person?.documentNumber,
      deuda: customer.currentBalance || 0,
    }));
  } catch (error) {
    console.error('Error en getClientesAction:', error);
    return [];
  }
}
