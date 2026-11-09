'use client';

import { useState } from 'react';
import { deleteUserAction } from '../actions/users.action';
import { DeleteDialog } from '@felipechandiadev/ui';
import { UserType } from './UserCard';

interface DeleteUserDialogProps {
  open: boolean;
  onClose: () => void;
  user: UserType;
}

export default function DeleteUserDialog({ open, onClose, user }: DeleteUserDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    setError(null);
    setIsLoading(true);

    try {
      const result = await deleteUserAction(user.id);

      if (!result.success) {
        setError(result.error || 'Error al eliminar usuario');
        return;
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DeleteDialog
      open={open}
      onClose={onClose}
      onConfirm={handleDelete}
      title="Confirmar Eliminación"
      message={<>¿Estás seguro de que deseas eliminar al usuario <strong>{user.userName}</strong>? Esta acción no se puede deshacer.</>}
      isSubmitting={isLoading}
      errors={error ? [error] : []}
    />
  );
}
