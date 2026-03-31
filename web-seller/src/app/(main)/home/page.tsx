"use client";

import React from "react";
import { useSession } from "next-auth/react";
import { PerformanceCard } from "@/features/home/components/PerformanceCard";
import { ProcessButton } from "@/features/home/components/ProcessButton";
import { PERFORMANCE_MOCK } from "@/lib/mocks/performance.mock";
import {
  TrendingUp,
  DollarSign,
  Wallet,
  ClipboardList,
  Users,
  BarChart3,
  ArrowDownUp,
  FileText,
  Zap,
} from "lucide-react";

export default function HomePage() {
  const { data: session } = useSession();
  const displayName = session?.user?.name || "Vendedor";

  return (
    <>
      <main className="p-6 space-y-8 pb-32">
        {/* Performance Cards */}
        <section className="space-y-3 animate-slideIn">
          <PerformanceCard
            icon={DollarSign}
            label="Ventas este mes"
            value={`$${PERFORMANCE_MOCK.ventasMes.toLocaleString("es-AR")}`}
            color="blue"
          />
          <PerformanceCard
            icon={Wallet}
            label="Recaudado este mes"
            value={`$${PERFORMANCE_MOCK.recaudadoMes.toLocaleString("es-AR")}`}
            color="emerald"
          />
          <PerformanceCard
            icon={TrendingUp}
            label="Comisiones del mes"
            value={`$${PERFORMANCE_MOCK.comisionTotal.toLocaleString("es-AR")}`}
            color="amber"
          />
        </section>

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>

        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <ProcessButton
              icon={ClipboardList}
              label="Nueva Venta"
              href="/nueva-venta"
              color="blue"
            />
            <ProcessButton
              icon={ArrowDownUp}
              label="Cobranza"
              href="/cobranza"
              color="emerald"
            />
          </div>
        </section>

        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <ProcessButton
              icon={BarChart3}
              label="Mis Comisiones"
              href="/ventas"
              color="slate"
              outlined
            />
          </div>
        </section>
      </main>
    </>
  );
}
