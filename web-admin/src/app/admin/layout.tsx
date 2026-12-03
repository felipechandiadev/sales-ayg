"use client";
// previously declared global in global.d.ts, removed duplicate to avoid conflicts

import { useState } from "react";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import TopBar from "@/shared/components/ui/TopBar/TopBar";
import { SideBarMenuItem } from "@/shared/components/ui/TopBar/SideBar";
import ChangePasswordDialog from "@/shared/components/ui/Dialog/ChangePasswordDialog";

interface AdminLayoutProps {
  children: React.ReactNode;
}

const menuItems: SideBarMenuItem[] = [
  {
    id: 'dashboard',
    label: 'Panel',
    url: '/admin',
  },
  {
    id: 'transactions',
    label: 'Transacciones de venta',
    url: '/admin/transactions',
  },
  {
    id: 'sellers-group',
    label: 'Vendedores',
    children: [
      { id: 'sellers', label: 'Lista de vendedores', url: '/admin/sellers' },
      { id: 'seller-performance', label: 'Desempeño', url: '/admin/sellers/performance' },
      { id: 'seller-goals', label: 'Metas', url: '/admin/sellers/goals' },
      { id: 'commission-plans', label: 'Planes de comisión', url: '/admin/sellers/plans' },
      { id: 'commission-statements', label: 'Liquidaciones', url: '/admin/sellers/statements' },
    ],
  },
  {
    id: 'customers',
    label: 'Clientes',
    url: '/admin/customers',
  },
  {
    id: 'products',
    label: 'Productos',
    url: '/admin/catalog?tab=products',
  },
  {
    id: 'accounting',
    label: 'Contabilidad',
    url: '/admin/accounting',
  },
  {
    id: 'users',
    label: 'Usuarios',
    url: '/admin/users',
  },
  {
    id: 'notifications',
    label: 'Notificaciones',
    url: '/admin/notifications',
  },
  {
    id: 'company',
    label: 'Empresa',
    url: '/admin/company',
  },
  {
    id: 'reports',
    label: 'Reportes',
    children: [
      {
        id: 'reports-sales',
        label: 'Resumen de Ventas',
        url: '/admin/reports/sales-summary',
      },
      {
        id: 'reports-pending',
        label: 'Pagos Pendientes',
        url: '/admin/reports/pending-payments',
      },
      {
        id: 'reports-cashflow',
        label: 'Movimiento de Caja',
        url: '/admin/reports/cash-flow',
      },
      {
        id: 'reports-salesperson',
        label: 'Análisis por Vendedor',
        url: '/admin/reports/salesperson-analytics',
      },
    ],
  },
];

const getPageTitle = (pathname: string): string => {
  if (pathname === '/admin' || pathname === '/admin/') {
    return 'Dashboard';
  }
  if (pathname === '/admin/company' || pathname === '/admin/company/') {
    return 'Gestión de Empresa';
  }
  if (pathname === '/admin/users' || pathname === '/admin/users/') {
    return 'Gestión de Usuarios';
  }
  if (pathname === '/admin/sellers/performance' || pathname === '/admin/sellers/performance/') {
    return 'Desempeño de Vendedores';
  }
  if (pathname === '/admin/sellers/statements' || pathname === '/admin/sellers/statements/') {
    return 'Liquidaciones de Comisión';
  }
  if (pathname === '/admin/sellers/plans' || pathname === '/admin/sellers/plans/') {
    return 'Planes de Comisión';
  }
  if (pathname === '/admin/sellers/goals' || pathname === '/admin/sellers/goals/') {
    return 'Metas de Vendedores';
  }
  if (pathname === '/admin/sellers' || pathname === '/admin/sellers/') {
    return 'Vendedores';
  }
  if (pathname === '/admin/audit' || pathname === '/admin/audit/') {
    return 'Auditoría';
  }
  if (pathname === '/admin/notifications' || pathname === '/admin/notifications/') {
    return 'Notificaciones';
  }
  if (pathname.startsWith('/admin/reports')) {
    if (pathname.includes('sales-summary')) return 'Resumen de Ventas';
    if (pathname.includes('pending-payments')) return 'Pagos Pendientes';
    if (pathname.includes('cash-flow')) return 'Movimiento de Caja';
    if (pathname.includes('salesperson-analytics')) return 'Análisis por Vendedor';
    return 'Reportes';
  }
  if (pathname.startsWith('/admin/catalog')) {
    // Use inline type assertion for globalThis
    if (typeof globalThis !== 'undefined' && (globalThis as { __activeTab?: string }).__activeTab) {
      if ((globalThis as { __activeTab?: string }).__activeTab === 'products') return 'Gestión de Productos';
      if ((globalThis as { __activeTab?: string }).__activeTab === 'categories') return 'Gestión de Categorías';
      if ((globalThis as { __activeTab?: string }).__activeTab === 'units') return 'Gestión de Unidades';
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
  }  if (pathname.startsWith('/admin/transactions/sale-orders')) {
    return 'Transacciones de venta';
  }
  if (pathname.startsWith('/admin/accounting')) {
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
  if (typeof globalThis !== 'undefined' && (globalThis as { __activeTab?: string }).__activeTab) {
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
        firstName={session?.user?.firstName}
        lastName={session?.user?.lastName}
        onOpenChangePassword={() => setIsChangePasswordDialogOpen(true)}
      />
      
      {/* Main content with top padding to account for fixed TopBar */}
      <main className="pt-20 px-4 sm:px-8 overflow-x-auto">
        {children}
      </main>

      <ChangePasswordDialog
        isOpen={isChangePasswordDialogOpen}
        onClose={() => setIsChangePasswordDialogOpen(false)}
      />
    </div>
  );
}
