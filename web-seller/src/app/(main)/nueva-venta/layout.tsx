import { getClientesAction, ClienteBasico } from '@/features/clientes/actions/get-clientes.action';
import { ClientesProvider } from './clientes-provider';

export default async function NuevaVentaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let clientes: ClienteBasico[] = [];

  try {
    clientes = await getClientesAction();
  } catch (error) {
    console.error('Error cargando clientes:', error);
    clientes = [];
  }

  return <ClientesProvider clientes={clientes}>{children}</ClientesProvider>;
}
