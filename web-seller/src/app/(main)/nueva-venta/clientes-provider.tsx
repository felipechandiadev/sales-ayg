'use client';

import { createContext, useContext, ReactNode } from 'react';
import { ClienteBasico } from '@/features/clientes/actions/get-clientes.action';

const ClientesContext = createContext<ClienteBasico[]>([]);

export function ClientesProvider({
  clientes,
  children,
}: {
  clientes: ClienteBasico[];
  children: ReactNode;
}) {
  return (
    <ClientesContext.Provider value={clientes}>
      {children}
    </ClientesContext.Provider>
  );
}

export function useClientesContext() {
  return useContext(ClientesContext);
}
