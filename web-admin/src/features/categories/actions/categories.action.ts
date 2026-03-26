'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';
import { revalidatePath } from 'next/cache';
import type { Category, CreateCategoryDTO, UpdateCategoryDTO } from '../types/category.types';

const API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

/**
 * Get all categories
 */
export async function getCategories(search?: string): Promise<{ success: boolean; data?: Category[]; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado - por favor inicia sesión' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    try {
      // include search query if provided
      let url = `${API_URL}/categories`;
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
        console.error('Error fetching categories:', errorText);
        return { success: false, error: `Error al cargar categorías: ${response.status}` };
      }

      const responseData = await response.json();
      // Backend returns { data: Category[], timestamp: string }
      const categories = Array.isArray(responseData.data) ? responseData.data : responseData;
      return { success: true, data: categories };
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        return { success: false, error: 'Timeout al conectar con el servidor' };
      }
      throw fetchError;
    }
  } catch (error) {
    console.error('Error in getCategories:', error);
    return {
      success: false,
      error: 'No se pudo conectar con el servidor. Por favor intenta más tarde.',
    };
  }
}

/**
 * Create a new category
 */
export async function createCategoryAction(
  categoryData: CreateCategoryDTO
): Promise<{ success: boolean; data?: Category; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado' };
    }

    const response = await fetch(`${API_URL}/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
      body: JSON.stringify(categoryData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error creating category:', errorText);
      
      // Try to parse error message from backend
      try {
        const errorData = JSON.parse(errorText);
        return { success: false, error: errorData.message || `Error al crear categoría: ${response.status}` };
      } catch {
        return { success: false, error: `Error al crear categoría: ${response.status}` };
      }
    }

    const data = await response.json();
    revalidatePath('/admin/categories');
    return { success: true, data: data.data };
  } catch (error) {
    console.error('Error in createCategoryAction:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    };
  }
}

/**
 * Update an existing category
 */
export async function updateCategoryAction(
  categoryData: UpdateCategoryDTO
): Promise<{ success: boolean; data?: Category; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado' };
    }

    const { id, ...updateData } = categoryData;

    const response = await fetch(`${API_URL}/categories/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
      body: JSON.stringify(updateData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error updating category:', errorText);
      
      // Try to parse error message from backend
      try {
        const errorData = JSON.parse(errorText);
        return { success: false, error: errorData.message || `Error al actualizar categoría: ${response.status}` };
      } catch {
        return { success: false, error: `Error al actualizar categoría: ${response.status}` };
      }
    }

    const data = await response.json();
    revalidatePath('/admin/categories');
    return { success: true, data: data.data };
  } catch (error) {
    console.error('Error in updateCategoryAction:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    };
  }
}

/**
 * Delete a category
 */
export async function deleteCategoryAction(
  categoryId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado' };
    }

    const response = await fetch(`${API_URL}/categories/${categoryId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error deleting category:', errorText);
      
      // Try to parse error message from backend
      try {
        const errorData = JSON.parse(errorText);
        return { success: false, error: errorData.message || `Error al eliminar categoría: ${response.status}` };
      } catch {
        return { success: false, error: `Error al eliminar categoría: ${response.status}` };
      }
    }

    revalidatePath('/admin/categories');
    return { success: true };
  } catch (error) {
    console.error('Error in deleteCategoryAction:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    };
  }
}
