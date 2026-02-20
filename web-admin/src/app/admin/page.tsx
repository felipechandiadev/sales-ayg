'use client';

import { useSession } from "next-auth/react";
import Image from "next/image";

export default function AdminPage() {
  const { data: session } = useSession();

  return (
    <div className="max-w-4xl mx-auto py-8">
      {/* Welcome Card */}
      <div className="bg-background rounded-lg shadow-2xl p-8 mb-6">
        <div className="flex items-center gap-4 mb-6">
          <Image
            src="/logo.svg"
            alt="AYG Logo"
            width={80}
            height={80}
            priority
          />
          <div>
            <h1 className="text-3xl font-bold text-primary">Bienvenido al Sistema</h1>
            <p className="text-lg text-foreground mt-2">
              Panel de Administración AYG
            </p>
          </div>
        </div>

        {/* User Info */}
        <div className="bg-primary/5 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-primary mb-4">Tu Información</h2>
          <div className="space-y-2">
            <p className="text-foreground">
              <span className="font-medium">Usuario:</span> {session?.user?.name || "N/A"}
            </p>
            <p className="text-foreground">
              <span className="font-medium">Email:</span> {session?.user?.email || "N/A"}
            </p>
            <p className="text-foreground">
              <span className="font-medium">Rol:</span>{" "}
              <span
                className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                  session?.user?.role === "ADMIN"
                    ? "bg-primary/20 text-primary"
                    : "bg-secondary/20 text-secondary"
                }`}
              >
                {session?.user?.role === "ADMIN" ? "Administrador" : "Vendedor"}
              </span>
            </p>
          </div>
        </div>

        {/* Quick Links */}
        <div className="bg-background rounded-lg border-2 border-primary/20 p-6">
          <h2 className="text-xl font-bold text-primary mb-4">Accesos Rápidos</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a
              href="/admin/users"
              className="block p-4 bg-primary/5 hover:bg-primary/10 rounded-lg transition-colors border border-primary/20"
            >
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary" style={{ fontSize: 32 }}>
                  group
                </span>
                <div>
                  <h3 className="font-bold text-foreground">Usuarios</h3>
                  <p className="text-sm text-foreground/70">Gestionar cuentas</p>
                </div>
              </div>
            </a>

            <div className="block p-4 bg-muted/20 rounded-lg border border-border opacity-50 cursor-not-allowed">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-muted" style={{ fontSize: 32 }}>
                  dashboard
                </span>
                <div>
                  <h3 className="font-bold text-foreground/50">Próximamente</h3>
                  <p className="text-sm text-foreground/50">Más funciones</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Company Info */}
      <div className="bg-background rounded-lg shadow-lg p-6 text-center">
        <h2 className="text-2xl font-bold text-primary mb-2">AYG</h2>
        <p className="text-sm text-foreground font-medium">
          SOC.COMERCIAL E INDUSTRIAL<br />APARICIO Y GARCIA LTDA.
        </p>
      </div>
    </div>
  );
}
