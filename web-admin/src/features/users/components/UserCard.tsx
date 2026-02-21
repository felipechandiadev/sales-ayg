'use client';

import { useState } from 'react';
import Badge from '@/shared/components/ui/Badge/Badge';
import IconButton from '@/shared/components/ui/IconButton/IconButton';
import DeleteUserDialog from './DeleteUserDialog';
import UpdateUserDialog from './UpdateUserDialog';

export interface UserType {
  id: string;
  userName: string;
  mail: string;
  rol?: string;
  person?: {
    firstName?: string;
    lastName?: string;
    name?: string; // legacy/full name
    dni?: string;
    documentNumber?: string; // alias for dni
    phone?: string;
  };
}

interface UserCardProps {
  user: UserType;
  dataTestId?: string;
}

const UserCard: React.FC<UserCardProps> = ({ user, dataTestId }) => {
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openUpdateDialog, setOpenUpdateDialog] = useState(false);

  const fullName =
    (user.person?.firstName || user.person?.name || '') +
    (user.person?.lastName ? ' ' + user.person.lastName : '') ||
    user.userName ||
    user.mail;
  const isAdmin = user.userName === 'admin';

  const getRolBadgeVariant = (rol?: string): 'primary' | 'secondary' | 'success' | 'error' => {
    switch (rol?.toUpperCase()) {
      case 'ADMIN':
        return 'primary';
      case 'SELLER':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  const getRolLabel = (rol?: string): string => {
    switch (rol?.toUpperCase()) {
      case 'ADMIN':
        return 'Administrador';
      case 'SELLER':
        return 'Vendedor';
      default:
        return rol || 'Sin rol';
    }
  };

  return (
    <>
      <article
        className="border border-neutral-200 bg-white rounded-lg shadow-sm p-2 flex flex-col justify-between min-w-[260px]"
        data-test-id={dataTestId}
      >
        <div className="flex gap-4 mb-4">
          {/* Avatar */}
          <div className="flex-shrink-0">
            <div className="h-16 w-16 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center">
              <span
                className="material-symbols-outlined text-primary"
                style={{ fontSize: '1.8rem' }}
              >
                person
              </span>
            </div>
          </div>

          {/* Información */}
          <div className="flex-1 min-w-0">
            {/* Nombre */}
            <h3 className="text-lg font-semibold text-foreground truncate">
              {fullName}
            </h3>

            {/* Persona nombre (si distinto) */}
            {/* {user.person?.firstName && (
              <p className="text-xs text-neutral-500 truncate">
                {user.person.firstName} {user.person.lastName}
              </p>
            )} */}

            {/* Username and role on same line */}
            <div className="flex items-center gap-2">
              <p className="text-xs font-light text-neutral-600 truncate">
                @{user.userName}
              </p>
              {user.rol && (
                <Badge variant={getRolBadgeVariant(user.rol)}>
                  {getRolLabel(user.rol)}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Contacto */}
        <div className="space-y-2 text-xs mb-4">
          {!isAdmin && user.mail && (
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-neutral-500" style={{ fontSize: '0.875rem' }}>
                email
              </span>
              <p className="text-neutral-500 truncate">{user.mail}</p>
            </div>
          )}

          {user.person?.phone && (
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-neutral-500" style={{ fontSize: '0.875rem' }}>
                phone
              </span>
              <p className="text-neutral-500 truncate">{user.person.phone}</p>
            </div>
          )}

          { (user.person?.documentNumber || user.person?.dni) && (
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-neutral-500" style={{ fontSize: '0.875rem' }}>
                badge
              </span>
              <p className="text-neutral-500 truncate">{user.person.documentNumber || user.person.dni}</p>
            </div>
          )}
        </div>

        {/* Botones de acción */}
        <div className="flex justify-end items-center gap-1 pt-2 border-t border-neutral-100">
          <IconButton
            icon="edit"
            variant="basic"
            size="sm"
            title={`Editar usuario ${fullName}`}
            onClick={() => !isAdmin && setOpenUpdateDialog(true)}
            disabled={isAdmin}
            data-test-id={`${dataTestId}-edit`}
          />
          <IconButton
            icon="delete"
            variant="basic"
            size="sm"
            title={`Eliminar usuario ${fullName}`}
            onClick={() => !isAdmin && setOpenDeleteDialog(true)}
            disabled={isAdmin}
            data-test-id={`${dataTestId}-delete`}
          />
        </div>
      </article>

      {/* Dialogs */}
      <DeleteUserDialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        user={user}
      />

      <UpdateUserDialog
        open={openUpdateDialog}
        onClose={() => setOpenUpdateDialog(false)}
        user={user}
      />
    </>
  );
};

export default UserCard;
