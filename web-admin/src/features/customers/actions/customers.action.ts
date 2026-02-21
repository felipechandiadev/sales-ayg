'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function getCustomers(params: Record<string, any> = {}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.accessToken) throw new Error('No autenticado');

  const qs = new URLSearchParams(params).toString();
  const resp = await fetch(`${API_URL}/customers${qs ? `?${qs}` : ''}`, {
    headers: {
      Authorization: `Bearer ${session.user.accessToken}`,
      'Content-Type': 'application/json',
    },
    next: { revalidate: 300 },
  });
  if (!resp.ok) throw new Error('Error al cargar clientes');
  return resp.json();
}

export async function createCustomer(data: any) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.accessToken) throw new Error('No autenticado');

  const resp = await fetch(`${API_URL}/customers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.user.accessToken}`,
    },
    body: JSON.stringify(data),
  });

  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.message || 'Error al crear cliente');
  }

  return resp.json();
}

export async function updateCustomer(id: string, data: any) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.accessToken) throw new Error('No autenticado');

  const resp = await fetch(`${API_URL}/customers/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.user.accessToken}`,
    },
    body: JSON.stringify(data),
  });

  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.message || 'Error al actualizar cliente');
  }
  return resp.json();
}

export async function deleteCustomer(id: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.accessToken) throw new Error('No autenticado');

  const resp = await fetch(`${API_URL}/customers/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${session.user.accessToken}`,
    },
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(err || 'Error al eliminar cliente');
  }
  return { success: true };
}
