"use client";

import { Suspense } from "react";
import Tabs from "@/shared/components/ui/Tabs/Tabs";
import { ActiveTabProvider } from "@/shared/providers/ActiveTabProvider";
import AccountingTabs from "./components/AccountingTabs";

export const dynamic = "force-dynamic";

export default function AccountingLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div>Cargando contabilidad...</div>}>
      <ActiveTabProvider>
        <div className="px-4 py-6">
          <AccountingTabs />
          <div className="mt-4">{children}</div>
        </div>
      </ActiveTabProvider>
    </Suspense>
  );
}
