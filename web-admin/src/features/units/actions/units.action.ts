'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';
import { revalidatePath } from 'next/cache';
import type { Unit, CreateUnitDTO, UpdateUnitDTO } from '../types/unit.types';

const API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

/**
 * Get all units
 */
export async function getUnits(search?: string): Promise<{ success: boolean; data?: Unit[]; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado - por favor inicia sesión' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    try {
      let url = `${API_URL}/units`;
      if (search) {
        const params = new URLSearchParams();
        params.set('search', search);
        url += `?${params.toString()}`;
      }
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.user.accessToken}`,
        },
        cache: 'no-store',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error fetching units:', errorText);
        return { success: false, error: `Error al cargar unidades: ${response.status}` };
      }

      const responseData = await response.json();
      // Backend returns { data: Unit[], timestamp: string }
      const units = Array.isArray(responseData.data) ? responseData.data : responseData;
      return { success: true, data: units };
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        return { success: false, error: 'Timeout al conectar con el servidor' };
      }
      throw fetchError;
    }
  } catch (error) {
    console.error('Error in getUnits:', error);
    return {
      success: false,
      error: 'No se pudo conectar con el servidor. Por favor intenta más tarde.',
    };
  }
}

/**
 * Create a new unit
 */
export async function createUnitAction(
  unitData: CreateUnitDTO
): Promise<{ success: boolean; data?: Unit; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${API_URL}/units`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.user.accessToken}`,
        },
        body: JSON.stringify(unitData),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error creating unit:', errorText);
        return { success: false, error: `Error al crear unidad: ${response.status}` };
      }

      const responseData = await response.json();
      const unit = responseData.data || responseData;
      revalidatePath('/admin/catalog/units');
      return { success: true, data: unit };
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        return { success: false, error: 'Timeout al conectar con el servidor' };
      }
      throw fetchError;
    }
  } catch (error) {
    console.error('Error in createUnitAction:', error);
    return {
      success: false,
      error: 'No se pudo conectar con el servidor. Por favor intenta más tarde.',
    };
  }
}

/**
 * Update a unit
 */
export async function updateUnitAction(
  id: string,
  unitData: UpdateUnitDTO
): Promise<{ success: boolean; data?: Unit; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${API_URL}/units/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.user.accessToken}`,
        },
        body: JSON.stringify(unitData),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error updating unit:', errorText);
        return { success: false, error: `Error al actualizar unidad: ${response.status}` };
      }

      const responseData = await response.json();
      const unit = responseData.data || responseData;
      revalidatePath('/admin/catalog/units');
      return { success: true, data: unit };
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        return { success: false, error: 'Timeout al conectar con el servidor' };
      }
      throw fetchError;
    }
  } catch (error) {
    console.error('Error in updateUnitAction:', error);
    return {
      success: false,
      error: 'No se pudo conectar con el servidor. Por favor intenta más tarde.',
    };
  }
}

/**
 * Delete a unit
 */
export async function deleteUnitAction(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${API_URL}/units/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.user.accessToken}`,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error deleting unit:', errorText);
        return { success: false, error: `Error al eliminar unidad: ${response.status}` };
      }

      revalidatePath('/admin/catalog/units');
      return { success: true };    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        return { success: false, error: 'Timeout al conectar con el servidor' };
      }
      throw fetchError;
    }
  } catch (error) {
    console.error('Error in deleteUnitAction:', error);
    return {
      success: false,
      error: 'No se pudo conectar con el servidor. Por favor intenta más tarde.',
    };
  }
}
