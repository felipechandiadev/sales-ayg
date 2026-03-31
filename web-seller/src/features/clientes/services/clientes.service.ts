/**
 * DEPRECATED: Use Server Actions instead (clientes.actions.ts)
 * 
 * Services should NOT make direct HTTP calls to the backend.
 * Backend access must go through Server Actions to keep API URLs hidden from client.
 * 
 * Use:
 * - import { getClientesAction, createClienteAction, getClienteByIdAction } from '../actions/clientes.actions'
 * - const clientes = await getClientesAction()
 * - const cliente = await createClienteAction({ ... })
 * - const cliente = await getClienteByIdAction(id)
 */

console.warn('[DEPRECATED] clientesService.ts - Use Server Actions from actions/clientes.actions.ts instead');

export const clientesService = {
  getClientes: () => {
    throw new Error('[DEPRECATED] Use getClientesAction() from actions/clientes.actions.ts instead');
  },
  getClienteById: () => {
    throw new Error('[DEPRECATED] Use getClienteByIdAction() from actions/clientes.actions.ts instead');
  },
  createCliente: () => {
    throw new Error('[DEPRECATED] Use createClienteAction() from actions/clientes.actions.ts instead');
  },
};
