import { Producto } from '../types/producto.types';

/**
 * DEPRECATED: Use Server Actions instead (productosAction.ts)
 * 
 * Services should NOT make direct HTTP calls to the backend.
 * Backend access must go through Server Actions to keep API URLs hidden from client.
 * 
 * Use:
 * - import { getProductosAction, getProductoImageAction } from '../actions/productos.actions'
 * - const productos = await getProductosAction()
 */

export const productosService = {
  async getProductos(): Promise<Producto[]> {
    throw new Error('DEPRECATED: Use getProductosAction() from actions/productos.actions.ts instead');
  },

  async getProductoById(): Promise<Producto> {
    throw new Error('DEPRECATED: Use Server Actions instead');
  },

  async getProductoByBarcode(): Promise<Producto> {
    throw new Error('DEPRECATED: Use Server Actions instead');
  },

  async getProductoImage(): Promise<string | null> {
    throw new Error('DEPRECATED: Use getProductoImageAction() from actions/productos.actions.ts instead');
  },
};
