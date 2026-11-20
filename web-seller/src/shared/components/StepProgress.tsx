'use client';

import React from 'react';

interface StepProgressProps {
  /** Títulos de los pasos, en orden. */
  steps: string[];
  /** Paso activo (0-based). */
  current: number;
}

/**
 * Indicador de avance de un flujo por pasos, pensado para pantalla de celular: una barra por paso y el
 * nombre del paso actual. Es solo visual; la navegación la maneja cada pantalla.
 */
export function StepProgress({ steps, current }: StepProgressProps) {
  return (
    <div className="space-y-2" role="group" aria-label={`Paso ${current + 1} de ${steps.length}: ${steps[current]}`}>
      <div className="flex gap-2" aria-hidden>
        {steps.map((title, index) => (
          <div key={title} className={`h-1.5 flex-1 rounded-full transition-colors ${index <= current ? 'bg-orange-500' : 'bg-slate-200'}`} />
        ))}
      </div>
      <p className="text-xs font-black uppercase tracking-widest text-slate-500">
        Paso {current + 1} de {steps.length} · <span className="text-slate-800">{steps[current]}</span>
      </p>
    </div>
  );
}
