'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { revalidatePath } from 'next/cache';
import type { Product, CreateProductDTO, UpdateProductDTO } from '../types/product.types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

/**
 * Get all products
 */
export async function getProducts(search?: string): Promise<{ success: boolean; data?: Product[]; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado - por favor inicia sesión' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    try {
      let url = `${API_URL}/products`;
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
    if (productData.unitId) formData.append('unitId', productData.unitId);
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
    revalidatePath('/admin/inventory/products');
    return { success: true, data: data.data };
  } catch (error) {
    console.error('Error in createProductAction:', error);
    let msg = error instanceof Error ? error.message : 'Error desconocido';
    // detect Next.js body limit error
    if (typeof msg === 'string' && msg.includes('Body exceeded')) {
      msg = 'El archivo es demasiado grande y supera el límite permitido por el servidor';
    }
    return {
      success: false,
      error: msg,
    };
  }
}

/**
 * Update an existing product
 */
export async function updateProductAction(
  productData: UpdateProductDTO,
  file?: File
): Promise<{ success: boolean; data?: Product; error?: string }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      return { success: false, error: 'No autorizado' };
    }

    const { id, ...updateData } = productData;

    let response;
    if (file) {
      // send as multipart with file
      const formData = new FormData();
      Object.entries(updateData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      });
      formData.append('image', file);
      response = await fetch(`${API_URL}/products/${id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${session.user.accessToken}`,
        },
        body: formData,
      });
    } else {
      response = await fetch(`${API_URL}/products/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.user.accessToken}`,
        },
        body: JSON.stringify(updateData),
      });
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error updating product:', errorText);
      return { success: false, error: `Error al actualizar producto: ${response.status}` };
    }

    const data = await response.json();
    revalidatePath('/admin/inventory/products');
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

    revalidatePath('/admin/inventory/products');
    return { success: true };
  } catch (error) {
    console.error('Error in deleteProductAction:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    };
  }
}
