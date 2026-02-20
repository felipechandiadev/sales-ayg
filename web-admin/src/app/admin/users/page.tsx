import { Suspense } from 'react';
import { getUsers } from '@/features/users/actions/users.action';
import UserList from '@/features/users/components/UserList';

export const metadata = {
  title: 'Gestión de Usuarios',
  description: 'Administra los usuarios del sistema',
};

export default async function UsersPage() {
  try {
    const users = await getUsers();

    return (
      <div className="max-w-7xl mx-auto py-8">
        <Suspense fallback={<div className="text-center py-12">Cargando usuarios...</div>}>
          <UserList users={users} />
        </Suspense>
      </div>
    );
  } catch (error) {
    return (
      <div className="max-w-7xl mx-auto py-8">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Error al cargar los usuarios. Intenta recargar la página.
        </div>
      </div>
    );
  }
}
