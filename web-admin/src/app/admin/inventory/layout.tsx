"use client";

import { Suspense } from "react";
import { getProducts } from "@/features/products/actions/products.action";
import { getCategories } from "@/features/categories/actions/categories.action";
import { getUnits } from "@/features/units/actions/units.action";
import Tabs from "@/shared/components/ui/Tabs/Tabs";
import TopBar from "@/shared/components/ui/TopBar/TopBar";
import { ActiveTabProvider } from "@/shared/providers/ActiveTabProvider";
import InventoryTabs from "./components/InventoryTabs";
import "./components/InventoryTabs.module.css"; // Import global styles for tabs

const menuItems: { label: string; url: string }[] = [
  {
    label: "Dashboard",
    url: "/admin",
  },
  {
    label: "Productos",
    url: "/admin/inventory?tab=products",
  },
  {
    label: "Usuarios",
    url: "/admin/users",
  },
];

export const dynamic = "force-dynamic";

export default function InventoryLayout({ children }: { children: React.ReactNode }) {
  return (
    <ActiveTabProvider>
      <div>
        <TopBar title="Gestión de Inventario" logoSrc="/logo.svg" menuItems={menuItems} showUserButton />
        <InventoryTabs />
        <Suspense fallback={<div>Cargando...</div>}>
          {children}
        </Suspense>
      </div>
    </ActiveTabProvider>
  );
}
