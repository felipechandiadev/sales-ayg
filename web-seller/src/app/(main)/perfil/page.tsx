'use client';

import React from 'react';
import { Header } from '@/shared/components/Header';
import { useSession, signOut } from 'next-auth/react';
import { User, Mail, Phone, LogOut, Settings } from 'lucide-react';

export default function PerfilPage() {
  const { data: session } = useSession();

  const handleLogout = async () => {
    await signOut({ redirect: true, callbackUrl: '/login' });
  };

  return (
    <>
      <Header title="Mi Perfil" showBack={false} />

      <main className="p-6 space-y-8 pb-32">
        {/* Avatar Section */}
        <section className="text-center space-y-4">
          <div className="inline-block p-1.5 bg-gradient-primary rounded-2xl shadow-lg shadow-blue-500/30">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center text-white text-3xl font-black">
              AY
            </div>
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900">
              {session?.user?.name || 'Vendedor AYG'}
            </h1>
            <p className="text-sm text-slate-600 font-bold mt-1">
              {session?.user?.email || 'seller@ayg.com'}
            </p>
          </div>
        </section>

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>

        {/* Info Cards */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
            <div className="w-1 h-4 bg-gradient-primary rounded-full"></div>
            Información
          </h3>

          {/* Email Card */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 active:scale-95">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent border border-blue-200/30"></div>
            <div className="absolute inset-0 shadow-lg shadow-blue-500/5 group-hover:shadow-blue-500/10 rounded-2xl transition-shadow duration-300"></div>
            
            <div className="relative z-10 flex items-center gap-4">
              <div className="p-3 bg-blue-100/80 rounded-xl">
                <Mail className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">Email</p>
                <p className="font-bold text-slate-900 truncate">
                  {session?.user?.email || 'seller@ayg.com'}
                </p>
              </div>
            </div>
          </div>

          {/* Rol Card */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 active:scale-95">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-200/30"></div>
            <div className="absolute inset-0 shadow-lg shadow-emerald-500/5 group-hover:shadow-emerald-500/10 rounded-2xl transition-shadow duration-300"></div>
            
            <div className="relative z-10 flex items-center gap-4">
              <div className="p-3 bg-emerald-100/80 rounded-xl">
                <User className="w-6 h-6 text-emerald-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">Rol</p>
                <p className="font-bold text-slate-900">Vendedor Autorizado</p>
              </div>
            </div>
          </div>

          {/* Platform Card */}
          <div className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 active:scale-95">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-200/30"></div>
            <div className="absolute inset-0 shadow-lg shadow-amber-500/5 group-hover:shadow-amber-500/10 rounded-2xl transition-shadow duration-300"></div>
            
            <div className="relative z-10 flex items-center gap-4">
              <div className="p-3 bg-amber-100/80 rounded-xl">
                <Phone className="w-6 h-6 text-amber-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">Plataforma</p>
                <p className="font-bold text-slate-900">PWA • Móvil • Desktop</p>
              </div>
            </div>
          </div>
        </section>

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>

        {/* Actions */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
            <div className="w-1 h-4 bg-gradient-primary rounded-full"></div>
            Acciones
          </h3>

          <button className="w-full group relative flex items-center justify-center gap-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white px-6 py-4 rounded-xl font-bold transition-all duration-300 uppercase tracking-wider text-sm overflow-hidden">
            {/* Shine effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500"></div>
            <Settings className="w-5 h-5 relative z-10" />
            <span className="relative z-10">Configuración</span>
          </button>

          <button
            onClick={handleLogout}
            className="w-full group relative flex items-center justify-center gap-3 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 px-6 py-4 rounded-xl font-bold transition-all duration-300 uppercase tracking-wider text-sm overflow-hidden"
          >
            {/* Shine effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500"></div>
            <LogOut className="w-5 h-5 relative z-10" />
            <span className="relative z-10">Cerrar Sesión</span>
          </button>
        </section>
      </main>
    </>
  );
}
