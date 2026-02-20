'use client';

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
    id: 'users',
    label: 'Usuarios',
    url: '/admin/users',
  },
];

const getPageTitle = (pathname: string): string => {
  if (pathname === '/admin' || pathname === '/admin/') {
    return 'Dashboard';
  }
  if (pathname === '/admin/users' || pathname === '/admin/users/') {
    return 'Gestión de Usuarios';
  }
  return 'AYG Admin';
};

export default function AdminLayout({ children }: AdminLayoutProps) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);
  const [isChangePasswordDialogOpen, setIsChangePasswordDialogOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <TopBar
        title={pageTitle}
        logoSrc="/logo.svg"
        menuItems={menuItems}
        showUserButton={true}
        userName={session?.user?.name || 'Usuario'}
        onOpenChangePassword={() => setIsChangePasswordDialogOpen(true)}
      />
      
      {/* Main content with top padding to account for fixed TopBar */}
      <main className="pt-20 px-4 md:px-8">
        {children}
      </main>

      <ChangePasswordDialog
        isOpen={isChangePasswordDialogOpen}
        onClose={() => setIsChangePasswordDialogOpen(false)}
      />
    </div>
  );
}
