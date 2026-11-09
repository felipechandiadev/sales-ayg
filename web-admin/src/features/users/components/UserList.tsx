'use client';

import { useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TextField } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import UserCard, { UserType } from './UserCard';
import CreateUserDialog from './CreateUserDialog';
import { Search } from 'lucide-react';

interface UserListProps {
  users: UserType[];
}

const UserList: React.FC<UserListProps> = ({ users }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [_isPending, startTransition] = useTransition();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setSearch(value);

    startTransition(() => {
      const params = new URLSearchParams(searchParams);

      if (value) {
        params.set('search', value);
      } else {
        params.delete('search');
      }

      router.replace(`/admin/users?${params.toString()}`);
    });
  };

  // Filtrar usuarios por búsqueda local
  const filteredUsers = users.filter((user) => {
    const searchLower = search.toLowerCase();
    return (
      user.userName.toLowerCase().includes(searchLower) ||
      user.mail.toLowerCase().includes(searchLower) ||
      (user.person?.name?.toLowerCase().includes(searchLower) ?? false) ||
      (user.person?.documentNumber?.toLowerCase().includes(searchLower) ?? false)
    );
  });

  return (
    <div className="w-full">
      {/* Header con búsqueda y botón agregar */}
      <div className="flex items-center justify-between mb-6 gap-4">
        <IconButton
          icon="Plus" ariaLabel="Agregar usuario"
          variant="ghost"
          onClick={() => setOpenCreateDialog(true)}
          title="Crear Usuario"
        />

        <div className="w-full max-w-sm">
          <TextField
            label="Buscar"
            value={search}
            onChange={handleSearchChange}
            placeholder="Buscar por usuario, nombre o DNI"
            startAdornment={<Search size={20} />}
          />
        </div>
      </div>

      {/* Grid de tarjetas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
        {filteredUsers && filteredUsers.length > 0 ? (
          filteredUsers.map((user) => (
            <UserCard
              key={user.id}
              user={user}
              dataTestId={`user-card-${user.id}`}
            />
          ))
        ) : (
          <div className="col-span-full text-center text-neutral-500 py-12">
            {search ? `No hay coincidencias para "${search}"` : 'No hay usuarios para mostrar'}
          </div>
        )}
      </div>

      {/* CreateUserDialog */}
      <CreateUserDialog
        open={openCreateDialog}
        onClose={() => setOpenCreateDialog(false)}
      />
    </div>
  );
};

export default UserList;
