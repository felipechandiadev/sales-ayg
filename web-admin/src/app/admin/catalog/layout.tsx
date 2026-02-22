"use client";

import { Suspense } from "react";
import { getProducts } from "@/features/products/actions/products.action";
import { getCategories } from "@/features/categories/actions/categories.action";
import { getUnits } from "@/features/units/actions/units.action";
import Tabs from "@/shared/components/ui/Tabs/Tabs";
import TopBar from "@/shared/components/ui/TopBar/TopBar";
import { ActiveTabProvider } from "@/shared/providers/ActiveTabProvider";
import CatalogTabs from "./components/CatalogTabs";
import "./components/CatalogTabs.module.css"; // Import global styles for tabs

const menuItems: { label: string; url: string }[] = [
  {
    label: "Dashboard",
    url: "/admin",
  },
  {
    label: "Productos",
    url: "/admin/catalog?tab=products",
  },
  {
    label: "Usuarios",
    url: "/admin/users",
  },
];

export const dynamic = "force-dynamic";

export default function CatalogLayout({ children }: { children: React.ReactNode }) {
  return (
    // wrap the entire client block in a suspense boundary.  ActiveTabProvider
    // uses `useSearchParams()` internally, which Next requires to be
    // rendered within a <Suspense> when doing server pre‑render checks.  This
    // was the source of the earlier build-time warning on "/admin/catalog".
    <Suspense fallback={<div>Cargando...</div>}>
      <ActiveTabProvider>
        <div>
          <CatalogTabs />
          {children}
        </div>
      </ActiveTabProvider>
    </Suspense>
  );
}
