'use client';

import { useState, useEffect } from 'react';
import { createUserAction } from '../actions/users.action';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';

interface CreateUserDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateUserDialog({ open, onClose }: CreateUserDialogProps) {
  const [userName, setUserName] = useState('');
  const [mail, setMail] = useState('');
  const [pass, setPass] = useState('');
  const [rol, setRol] = useState<'ADMIN' | 'SELLER'>('SELLER');

  // persona fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [documentType, setDocumentType] = useState<'RUN' | 'RUT' | 'PASSPORT' | 'OTHER'>('RUN');
  const [documentNumber, setDocumentNumber] = useState('');
  const [phone, setPhone] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const resetForm = () => {
    setUserName('');
    setMail('');
    setPass('');
    setRol('SELLER');
    setFirstName('');
    setLastName('');
    setDocumentType('RUN');
    setDocumentNumber('');
    setPhone('');
    setError(null);
    setIsLoading(false);
  };

  useEffect(() => {
    if (!open) resetForm();
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const result = await createUserAction({
        userName,
        mail,
        pass,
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
        setError(result.error || 'Error al crear usuario');
        return;
      }

      // Reset form
      setUserName('');
      setMail('');
      setPass('');
      setRol('SELLER');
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
          <h2 className="text-lg font-bold text-foreground">Crear Usuario</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-4">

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

          <TextField
            label="Contraseña"
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            required
            name="pass"
            passwordVisibilityToggle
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
              // RUT reservado sólo para empresas, no se muestra en formulario de usuario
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
              {isLoading ? 'Creando...' : 'Crear'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
