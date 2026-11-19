'use client';

import React from 'react';
import { Target } from 'lucide-react';
import type { GoalMetric, GoalStatus, SellerGoal } from '../services/goals.service';

const METRIC_LABEL: Record<GoalMetric, string> = {
  SALES: 'Ventas netas',
  COLLECTION: 'Cobranza neta',
  NEW_CUSTOMERS: 'Clientes nuevos',
};

const STATUS: Record<GoalStatus, { label: string; chip: string; bar: string }> = {
  ACHIEVED: { label: 'Cumplida', chip: 'bg-emerald-100 text-emerald-800', bar: 'bg-emerald-500' },
  ON_TRACK: { label: 'En camino', chip: 'bg-emerald-50 text-emerald-700', bar: 'bg-emerald-400' },
  AT_RISK: { label: 'En riesgo', chip: 'bg-amber-100 text-amber-800', bar: 'bg-amber-400' },
  BEHIND: { label: 'Atrasada', chip: 'bg-red-100 text-red-800', bar: 'bg-red-400' },
  MISSED: { label: 'No cumplida', chip: 'bg-red-100 text-red-800', bar: 'bg-red-400' },
  NOT_STARTED: { label: 'Por comenzar', chip: 'bg-slate-100 text-slate-700', bar: 'bg-slate-300' },
};

const format = (metric: GoalMetric, value: number) =>
  metric === 'NEW_CUSTOMERS' ? String(Math.round(value)) : `$${Math.round(value).toLocaleString('es-CL')}`;

interface GoalsCardProps {
  goals: SellerGoal[];
}

/** Metas del mes del vendedor con su avance. No se muestra si el administrador aún no le definió metas. */
export function GoalsCard({ goals }: GoalsCardProps) {
  if (goals.length === 0) return null;

  return (
    <section className="p-6 rounded-3xl border border-violet-200/50 bg-gradient-to-br from-violet-500/10 to-violet-600/5 space-y-5" aria-label="Metas del mes">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-2xl bg-gradient-to-br from-violet-400 to-violet-600 text-white shadow-lg shadow-violet-500/30">
          <Target className="w-6 h-6" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-600">Metas del mes</p>
      </div>

      {goals.map((goal) => {
        const style = STATUS[goal.status];
        const remaining = Math.max(0, goal.target - goal.actual);
        return (
          <div key={goal.id} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-800">{METRIC_LABEL[goal.metric]}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.chip}`}>{style.label}</span>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={Math.min(goal.percent, 100)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${Math.min(goal.percent, 100)}%` }} />
            </div>
            <p className="text-xs text-slate-600">
              {format(goal.metric, goal.actual)} de {format(goal.metric, goal.target)} ({goal.percent}%)
              {remaining > 0 && goal.status !== 'MISSED' ? ` · te faltan ${format(goal.metric, remaining)}` : ''}
            </p>
          </div>
        );
      })}
    </section>
  );
}
