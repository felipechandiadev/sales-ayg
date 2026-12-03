'use client';

import React, { useEffect, useRef, useState } from 'react';
import { signOut } from 'next-auth/react';
import { KeyRound, LogOut } from 'lucide-react';

interface UserProfileDropdownProps {
  userName?: string;
  firstName?: string;
  lastName?: string;
  onOpenChangePassword?: () => void;
}

/** Iniciales para el botón: nombre y apellido, o las dos primeras letras del usuario. */
export function profileInitials({ firstName, lastName, userName }: Pick<UserProfileDropdownProps, 'firstName' | 'lastName' | 'userName'>): string {
  const fromName = `${firstName?.trim()?.[0] ?? ''}${lastName?.trim()?.[0] ?? ''}`;
  return (fromName || userName?.trim().slice(0, 2) || '?').toUpperCase();
}

/**
 * Menú del usuario en la barra superior: nombre, cambiar contraseña y cerrar sesión.
 * Se cierra al hacer clic fuera, al pulsar Escape o al elegir una opción.
 */
export default function UserProfileDropdown({ userName, firstName, lastName, onOpenChangePassword }: UserProfileDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const fullName = `${firstName ?? ''} ${lastName ?? ''}`.trim();

  return (
    <div ref={rootRef} className="relative" data-test-id="user-profile-dropdown">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menú de usuario"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary transition-colors hover:bg-primary/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        data-test-id="user-profile-button"
      >
        {profileInitials({ firstName, lastName, userName })}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-12 z-50 w-60 rounded-lg border border-neutral-200 bg-background py-2 shadow-lg"
          data-test-id="user-profile-menu"
        >
          <div className="border-b border-neutral-200 px-4 pb-2">
            {fullName && <p className="truncate text-sm font-semibold text-foreground">{fullName}</p>}
            {userName && <p className="truncate text-xs text-neutral-500">@{userName}</p>}
          </div>
          {onOpenChangePassword && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onOpenChangePassword();
              }}
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-foreground hover:bg-neutral-100"
            >
              <KeyRound size={16} aria-hidden /> Cambiar contraseña
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => signOut({ callbackUrl: '/' })}
            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-foreground hover:bg-neutral-100"
          >
            <LogOut size={16} aria-hidden /> Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
