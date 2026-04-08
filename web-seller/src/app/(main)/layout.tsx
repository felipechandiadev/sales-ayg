'use client';

import { redirect } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { BottomNavTabs } from "@/shared/components/BottomNavTabs";
import { MainHeader } from "@/shared/components/MainHeader";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'unauthenticated') {
      redirect("/login");
    }
  }, [status]);

  if (status === 'loading') {
    return <div className="flex items-center justify-center min-h-screen">Cargando...</div>;
  }

  return (
    <>
      <MainHeader />
      <div className="relative pb-28 pt-[calc(4rem+env(safe-area-inset-top))] min-h-screen">
        {children}
      </div>
      <BottomNavTabs />
    </>
  );
}
