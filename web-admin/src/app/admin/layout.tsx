"use client";
// previously declared global in global.d.ts, removed duplicate to avoid conflicts

import { useState } from "react";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import TopBar from "@/shared/components/ui/TopBar/TopBar";
import ChangePasswordDialog from "@/shared/components/ui/Dialog/ChangePasswordDialog";

interface AdminLayoutProps {
  children: React.ReactNode;
}

const menuItems: { label: string; url: string }[] = [
  {
    label: 'Dashboard',
    url: '/admin',
  },
  {
    label: 'Productos',
    url: '/admin/catalog?tab=products',
  },
  {
    label: 'Clientes',
    url: '/admin/customers',
  },
    {
    label: 'Usuarios',
    url: '/admin/users',
  },
  {
    label: 'Contabilidad',
    url: '/admin/accounting?tab=accounts-receivable',
  },
  {
    label: 'Transacciones de ventas',
    url: '/admin/sales?tab=sale-notes',
  },
];

const getPageTitle = (pathname: string): string => {
  if (pathname === '/admin' || pathname === '/admin/') {
    return 'Dashboard';
  }
  if (pathname === '/admin/users' || pathname === '/admin/users/') {
    return 'Gestión de Usuarios';
  }
  if (pathname.startsWith('/admin/catalog')) {
    // Use inline type assertion for globalThis
    if (typeof globalThis !== 'undefined' && (globalThis as any).__activeTab) {
      if ((globalThis as any).__activeTab === 'products') return 'Gestión de Productos';
      if ((globalThis as any).__activeTab === 'categories') return 'Gestión de Categorías';
      if ((globalThis as any).__activeTab === 'units') return 'Gestión de Unidades';
    }
    // Fallback to client
    const search = typeof window !== 'undefined' ? window.location.search : '';
    if (search.includes('tab=products')) {
      return 'Gestión de Productos';
    }
    if (search.includes('tab=categories')) {
      return 'Gestión de Categorías';
    }
    if (search.includes('tab=units')) {
      return 'Gestión de Unidades';
    }
    return 'Gestión de Catálogo';
  }  if (pathname.startsWith('/admin/accounting')) {
    return 'Contabilidad';
  }
  if (pathname.startsWith('/admin/sales')) {
    return 'Transacciones de ventas';
  }  return 'AYG Admin';
};

export default function AdminLayout({ children }: AdminLayoutProps) {
  const { data: session } = useSession();
  const pathname = usePathname();
  // Use SSR activeTab if available
  let pageTitle;
  if (typeof globalThis !== 'undefined' && (globalThis as any).__activeTab) {
    pageTitle = getPageTitle(pathname);
  } else {
    pageTitle = getPageTitle(pathname);
  }
  const [isChangePasswordDialogOpen, setIsChangePasswordDialogOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <TopBar
        title={pageTitle}
        logoSrc="/logo.svg"
        menuItems={menuItems}
        showUserButton={true}
        userName={session?.user?.name || 'Usuario'}
        firstName={(session?.user as any)?.firstName}
        lastName={(session?.user as any)?.lastName}
        onOpenChangePassword={() => setIsChangePasswordDialogOpen(true)}
      />
      
      {/* Main content with top padding to account for fixed TopBar */}
      <main className="pt-20 px-8">
        {children}
      </main>

      <ChangePasswordDialog
        isOpen={isChangePasswordDialogOpen}
        onClose={() => setIsChangePasswordDialogOpen(false)}
      />
    </div>
  );
}
