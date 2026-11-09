'use server';

import { revalidatePath } from 'next/cache';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { logger } from '@/shared/utils/logger';

export interface PersonInfo {
  firstName: string;
  lastName?: string;
  documentType?: 'RUN' | 'RUT' | 'PASSPORT' | 'OTHER';
  documentNumber?: string;
  phone?: string;
}

export interface CreateUserInput {
  userName: string;
  mail: string;
  pass: string;
  rol: 'ADMIN' | 'SELLER';
  person?: PersonInfo; // datos opcionales de persona
}

export interface UpdateUserInput {
  id: string;
  userName?: string;
  mail?: string;
  rol?: 'ADMIN' | 'SELLER';
  person?: PersonInfo;
}

const API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

/**
 * Obtener lista de usuarios
 */
export async function getUsers() {
  try {
    const session = await getServerSession(authOptions);
    
    logger.debug('[getUsers] Session:', { userId: session?.user?.id, hasToken: !!session?.user?.accessToken });

    if (!session?.user?.accessToken) {
      throw new Error('No autenticado - Token no disponible');
    }

    const response = await fetch(`${API_URL}/users`, {
      headers: {
        Authorization: `Bearer ${session.user.accessToken}`,
        'Content-Type': 'application/json',
      },
      next: { revalidate: 300 },
    });

    logger.debug('[getUsers] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[getUsers] Error response:', errorText);
      throw new Error(`Error al cargar usuarios: ${response.status} ${errorText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('[getUsers] Error:', error);
    throw error;
  }
}

/**
 * Crear nuevo usuario
 */
export async function createUserAction(data: CreateUserInput) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      throw new Error('No autenticado');
    }

    const response = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Error al crear usuario');
    }

    const newUser = await response.json();
    
    // Revalidate users page
    revalidatePath('/admin/users');

    return { success: true, data: newUser };
  } catch (error) {
    console.error('[createUserAction] Error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Error desconocido' 
    };
  }
}

/**
 * Actualizar usuario
 */
export async function updateUserAction(data: UpdateUserInput) {
  try {
    const session = await getServerSession(authOptions);
    const { id, ...updateData } = data;

    if (!session?.user?.accessToken) {
      throw new Error('No autenticado');
    }

    const response = await fetch(`${API_URL}/users/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
      body: JSON.stringify(updateData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Error al actualizar usuario');
    }

    const updatedUser = await response.json();

    // Revalidate users page
    revalidatePath('/admin/users');

    return { success: true, data: updatedUser };
  } catch (error) {
    console.error('[updateUserAction] Error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Error desconocido' 
    };
  }
}

/**
 * Eliminar usuario
 */
export async function deleteUserAction(userId: string) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      throw new Error('No autenticado');
    }

    const response = await fetch(`${API_URL}/users/${userId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${session.user.accessToken}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Error al eliminar usuario');
    }

    // Revalidate users page
    revalidatePath('/admin/users');

    return { success: true };
  } catch (error) {
    console.error('[deleteUserAction] Error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Error desconocido' 
    };
  }
}
