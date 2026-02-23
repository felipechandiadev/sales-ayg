"use client";

import { Suspense } from "react";
import Tabs from "@/shared/components/ui/Tabs/Tabs";
import { ActiveTabProvider } from "@/shared/providers/ActiveTabProvider";
import SalesTabs from "./components/SalesTabs";

export const dynamic = "force-dynamic";

export default function SalesLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div>Cargando transacciones de ventas...</div>}>
      <ActiveTabProvider>
        <div className="px-4 py-6">
          <SalesTabs />
          <div className="mt-4">{children}</div>
        </div>
      </ActiveTabProvider>
    </Suspense>
  );
}
