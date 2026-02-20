'use client';

import { useSession, signOut } from "next-auth/react";
import { Button } from "@/shared/components/ui/Button/Button";
import Image from "next/image";

export default function AdminPage() {
  const { data: session } = useSession();

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-background rounded-lg shadow-2xl p-8 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Image
                src="/logo.svg"
                alt="AYG Logo"
                width={60}
                height={60}
                priority
              />
              <div>
                <h1 className="text-2xl font-bold text-primary">Panel de Administración</h1>
                <p className="text-sm text-foreground">AYG - Sistema de Ventas</p>
              </div>
            </div>
            <Button variant="outlined" onClick={() => signOut({ callbackUrl: "/" })}>
              Cerrar Sesión
            </Button>
          </div>
        </div>

        {/* User Info Card */}
        <div className="bg-background rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-primary mb-4">Información de Usuario</h2>
          <div className="space-y-2">
            <p className="text-foreground">
              <span className="font-medium">Usuario:</span> {session?.user?.name || "N/A"}
            </p>
            <p className="text-foreground">
              <span className="font-medium">Email:</span> {session?.user?.email || "N/A"}
            </p>
            <p className="text-foreground">
              <span className="font-medium">Rol:</span> {session?.user?.role || "N/A"}
            </p>
          </div>
        </div>

        {/* Welcome Message */}
        <div className="bg-background rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-primary mb-4">Bienvenido al Sistema</h2>
          <p className="text-foreground">
            Esta es la página de administración protegida. Solo usuarios autenticados pueden acceder aquí.
          </p>
        </div>
      </div>
    </div>
  );
}
