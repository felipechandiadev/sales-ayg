'use client';

import { useState, useEffect } from 'react';
import { updateUserAction } from '../actions/users.action';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import { UserType } from './UserCard';

interface UpdateUserDialogProps {
  open: boolean;
  onClose: () => void;
  user: UserType;
}

export default function UpdateUserDialog({ open, onClose, user }: UpdateUserDialogProps) {
  const [userName, setUserName] = useState('');
  const [mail, setMail] = useState('');
  const [rol, setRol] = useState<'ADMIN' | 'SELLER'>('SELLER');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [documentType, setDocumentType] = useState<'RUN' | 'RUT' | 'PASSPORT' | 'OTHER'>('RUN');
  const [documentNumber, setDocumentNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setUserName('');
      setMail('');
      setRol('SELLER');
      setError(null);
      setIsLoading(false);
    }
  }, [open]);

  useEffect(() => {
    if (open && user) {
      setUserName(user.userName);
      setMail(user.mail);
      setRol((user.rol as 'ADMIN' | 'SELLER') || 'SELLER');
      setFirstName(user.person?.firstName || user.person?.name || '');
      setLastName(user.person?.lastName || '');
      setDocumentNumber(user.person?.documentNumber || user.person?.dni || '');
      setPhone(user.person?.phone || '');
      setError(null);
    }
  }, [open, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const result = await updateUserAction({
        id: user.id,
        userName,
        mail,
        rol,
        person: {
          firstName,
          lastName: lastName || undefined,
          documentType,
          documentNumber: documentNumber || undefined,
          phone: phone || undefined,
        },
      });

      if (!result.success) {
        setError(result.error || 'Error al actualizar usuario');
        return;
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-foreground">Editar Usuario</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-4">
          {/* error is shown below, just before buttons */}

          <TextField
            label="Nombre de usuario"
            type="text"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            required
            name="userName"
          />

          <TextField
            label="Email"
            type="email"
            value={mail}
            onChange={(e) => setMail(e.target.value)}
            required
            name="mail"
          />

          <Select
            label="Rol"
            value={rol}
            onChange={(id) => setRol(id as 'ADMIN' | 'SELLER')}
            options={[
              { id: 'ADMIN', label: 'Administrador' },
              { id: 'SELLER', label: 'Vendedor' },
            ]}
            required
          />

          {/* persona info */}
          <hr />
          <h4 className="text-md font-semibold">Datos de persona</h4>
          <TextField
            label="Nombre"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
          <TextField
            label="Apellido"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
          <Select
            label="Tipo documento"
            value={documentType}
            onChange={(id) => setDocumentType(id as any)}
            options={[
              { id: 'RUN', label: 'RUN' },
              // RUT sólo para empresas
              { id: 'PASSPORT', label: 'Pasaporte' },
              { id: 'OTHER', label: 'Otro' },
            ]}
          />
          <TextField
            label="DNI"
            type={documentType === 'RUN' ? 'dni' : 'text'}
            value={documentNumber}
            onChange={(e) => setDocumentNumber(e.target.value)}
          />
          <TextField
            label="Teléfono"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            phonePrefix="+56"
          />

          {error && (
            <Alert variant="error">
              {error}
            </Alert>
          )}
          <div className="flex gap-3 pt-4 justify-between">
            <Button
              type="button"
              variant="outlined"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isLoading}
            >
              {isLoading ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
