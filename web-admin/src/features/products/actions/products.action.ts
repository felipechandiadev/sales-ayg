'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { revalidatePath } from 'next/cache';
import type { Product, CreateProductDTO, UpdateProductDTO } from '../types/product.types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

/**
 * Get all products
 */
export async function getProducts(): Promise<{ success: boolean; data?: Product[]; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado - por favor inicia sesión' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    try {
      const response = await fetch(`${API_URL}/products`, {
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
        console.error('Error fetching products:', errorText);
        return { success: false, error: `Error al cargar productos: ${response.status}` };
      }

      const responseData = await response.json();
      // Backend returns { data: Product[], timestamp: string }
      const products = Array.isArray(responseData.data) ? responseData.data : responseData;
      return { success: true, data: products };
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        return { success: false, error: 'Timeout al conectar con el servidor' };
      }
      throw fetchError;
    }
  } catch (error) {
    console.error('Error in getProducts:', error);
    return {
      success: false,
      error: 'No se pudo conectar con el servidor. Por favor intenta más tarde.',
    };
  }
}

/**
 * Create a new product
 */
export async function createProductAction(
  productData: CreateProductDTO,
  file?: File
): Promise<{ success: boolean; data?: Product; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado' };
    }

    // Create FormData to handle file upload
    const formData = new FormData();
    
    // Add product fields to FormData
    formData.append('name', productData.name);
    if (productData.description) formData.append('description', productData.description);
    if (productData.price !== undefined) formData.append('price', productData.price.toString());
    if (productData.categoryId) formData.append('categoryId', productData.categoryId);
    
    // Add file if provided
    if (file) {
      formData.append('image', file);
    }

    const response = await fetch(`${API_URL}/products`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.user.accessToken}`,
        // Don't set Content-Type header - browser will set it with boundary for multipart/form-data
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error creating product:', errorText);
      
      // Try to parse error message from backend
      try {
        const errorData = JSON.parse(errorText);
        return { success: false, error: errorData.message || `Error al crear producto: ${response.status}` };
      } catch {
        return { success: false, error: `Error al crear producto: ${response.status}` };
      }
    }

    const data = await response.json();
    revalidatePath('/admin/products');
    return { success: true, data: data.data };
  } catch (error) {
    console.error('Error in createProductAction:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    };
  }
}

/**
 * Update an existing product
 */
export async function updateProductAction(
  productData: UpdateProductDTO
): Promise<{ success: boolean; data?: Product; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado' };
    }

    const { id, ...updateData } = productData;

    const response = await fetch(`${API_URL}/products/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
      body: JSON.stringify(updateData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error updating product:', errorText);
      return { success: false, error: `Error al actualizar producto: ${response.status}` };
    }

    const data = await response.json();
    revalidatePath('/admin/products');
    return { success: true, data };
  } catch (error) {
    console.error('Error in updateProductAction:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    };
  }
}

/**
 * Delete a product
 */
export async function deleteProductAction(
  productId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado' };
    }

    const response = await fetch(`${API_URL}/products/${productId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error deleting product:', errorText);
      return { success: false, error: `Error al eliminar producto: ${response.status}` };
    }

    revalidatePath('/admin/products');
    return { success: true };
  } catch (error) {
    console.error('Error in deleteProductAction:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    };
  }
}
