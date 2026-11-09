'use server';

import { Session, getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';
import { Cliente } from '../types/cliente.types';
import { logger } from '@/shared/utils/logger';

const getBackendUrl = () => {
  const url = process.env.BACKEND_API_URL;
  if (!url) {
    throw new Error('BACKEND_API_URL no está configurado');
  }
  return url;
};

const mapCustomerToCliente = (customer: any): Cliente => {
  const person = customer.person || {};
  const nombre = person.businessName || `${person.firstName || ''} ${person.lastName || ''}`.trim() || 'Cliente sin nombre';

  const currentBalance = Number(customer.currentBalance ?? 0);
  const creditLimit = Number(customer.creditLimit ?? 0);
  const estado = currentBalance > creditLimit ? 'bloqueado' : currentBalance === 0 ? 'activo' : 'alerta';

  return {
    id: customer.id,
    nombre,
    credito: creditLimit,
    deuda: currentBalance,
    estado,
    contacto: {
      telefono: person.phone || '',
      email: person.email || '',
      direccion: person.address || '',
    },
    paymentTermsDays: Number(customer.paymentTermsDays ?? 0),
    assignedSellerId: customer.assignedSeller?.id || null,
    documentNumber: person.documentNumber || '',
    region: person.region || '',
    commune: person.commune || '',
  } as Cliente;
};

export async function getClientesAction(): Promise<Cliente[]> {
  try {
    const session = (await getServerSession(authOptions)) as Session | null;

    if (!session?.user?.accessToken || !session.user.id) {
      console.error('[getClientesAction] Missing auth:', {
        hasSession: !!session,
        hasToken: !!session?.user?.accessToken,
        hasId: !!session?.user?.id,
      });
      throw new Error('Usuario no autenticado');
    }

    const backendUrl = getBackendUrl();
    // Pass userId (User.id) instead of sellerId - backend will find the Seller.id internally
    const url = `${backendUrl}/customers?userId=${encodeURIComponent(session.user.id)}`;
    logger.debug('[getClientesAction] Fetching from backend (server-side)');
    logger.debug('[getClientesAction] Token:', session.user.accessToken.substring(0, 20) + '...');

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${session.user.accessToken}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('[getClientesAction] Backend error:', response.status, errorData);
      throw new Error(`Backend error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    logger.debug('[getClientesAction] Response received:', Array.isArray(data) ? data.length : 'not-array');

    const clientes = Array.isArray(data) ? data.map(mapCustomerToCliente) : [];
    return clientes;
  } catch (error) {
    console.error('[getClientesAction] Error:', error);
    throw error;
  }
}

export async function createClienteAction(payload: {
  name: string;
  phone: string;
  email: string;
  address: string;
  documentNumber?: string;
  paymentTermsDays?: number;
}): Promise<Cliente> {
  try {
    const session = (await getServerSession(authOptions)) as Session | null;

    if (!session?.user?.accessToken || !session.user.id) {
      console.error('[createClienteAction] Missing auth:', {
        hasSession: !!session,
        hasToken: !!session?.user?.accessToken,
        hasId: !!session?.user?.id,
      });
      throw new Error('Usuario no autenticado');
    }

    const backendUrl = getBackendUrl();
    const url = `${backendUrl}/customers`;
    logger.debug('[createClienteAction] Creating cliente (server-side)');

    const body = {
      businessName: payload.name,
      firstName: undefined,
      lastName: undefined,
      email: payload.email || undefined,
      phone: payload.phone,
      address: payload.address,
      documentNumber: payload.documentNumber || undefined,
      paymentTermsDays: payload.paymentTermsDays ?? 0,
      assignedSellerId: session.user.id,
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.user.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('[createClienteAction] Backend error:', response.status, errorData);
      throw new Error(`No se pudo crear el cliente: ${errorData}`);
    }

    const data = await response.json();
    logger.debug('[createClienteAction] Cliente creado exitosamente:', data.id);

    return mapCustomerToCliente(data);
  } catch (error) {
    console.error('[createClienteAction] Error:', error);
    throw error;
  }
}

export async function getClienteByIdAction(id: string): Promise<Cliente> {
  try {
    const session = (await getServerSession(authOptions)) as Session | null;

    if (!session?.user?.accessToken) {
      console.error('[getClienteByIdAction] Missing auth');
      throw new Error('Usuario no autenticado');
    }

    const backendUrl = getBackendUrl();
    const url = `${backendUrl}/customers/${encodeURIComponent(id)}`;
    logger.debug('[getClienteByIdAction] Fetching cliente by ID (server-side)');

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${session.user.accessToken}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('[getClienteByIdAction] Backend error:', response.status, errorData);
      throw new Error(`No se pudo obtener el cliente: ${response.status}`);
    }

    const data = await response.json();
    logger.debug('[getClienteByIdAction] Cliente retrieved:', data.id);

    return mapCustomerToCliente(data);
  } catch (error) {
    console.error('[getClienteByIdAction] Error:', error);
    throw error;
  }
}
