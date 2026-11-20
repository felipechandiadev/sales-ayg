"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useHomePerformance } from "@/features/home/hooks/useHomePerformance";
import { PerformanceCard } from "@/features/home/components/PerformanceCard";
import { ProcessButton } from "@/features/home/components/ProcessButton";
import { GoalsCard } from "@/features/home/components/GoalsCard";
import { useMyGoals } from "@/features/home/hooks/useMyGoals";
import {
  TrendingUp,
  DollarSign,
  Wallet,
  ClipboardList,
  BarChart3,
  ArrowDownUp,
} from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { data: performance, isLoading: isFetchingPerformance, isPlaceholderData } = useHomePerformance();
  const isLoading = isFetchingPerformance || isPlaceholderData;
  const { data: goals } = useMyGoals();
  const displayName = session?.user?.name || "Vendedor";

  const ventasMes = performance?.ventasMes ?? 0;
  const recaudadoMes = performance?.recaudadoMes ?? 0;
  const comisionTotal = performance?.comisionTotal ?? 0;

  const handleViewSales = () => {
    router.push("/ventas");
  };

  return (
    <>
      <main className="p-6 space-y-8 pb-32">
        {/* Performance Cards */}
        <section className="space-y-3 animate-slideIn">
          <PerformanceCard
            icon={DollarSign}
            label="Ventas este mes"
            value={isLoading ? 'Cargando...' : `$${ventasMes.toLocaleString('es-AR')}`}
            color="blue"
            onClick={handleViewSales}
          />
          <PerformanceCard
            icon={Wallet}
            label="Recaudado este mes"
            value={isLoading ? 'Cargando...' : `$${recaudadoMes.toLocaleString('es-AR')}`}
            color="emerald"
          />
          <PerformanceCard
            icon={TrendingUp}
            label="Comisiones del mes"
            value={isLoading ? 'Cargando...' : `$${comisionTotal.toLocaleString('es-AR')}`}
            color="amber"
          />
        </section>

        <GoalsCard goals={goals ?? []} />

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>

        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <ProcessButton
              icon={ClipboardList}
              label="Nota de Venta"
              href="/nueva-venta"
              color="blue"
            />
            <ProcessButton
              icon={ArrowDownUp}
              label="Recaudar"
              href="/cobranza"
              color="emerald"
            />
            <ProcessButton
              icon={Wallet}
              label="Mis comisiones"
              href="/liquidaciones"
              color="orange"
            />
          </div>
        </section>
      </main>
    </>
  );
}
