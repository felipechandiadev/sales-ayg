"use client";

import { Button } from '@felipechandiadev/ui';

interface WizardFooterProps {
  /** Índice del paso activo (0-based). */
  step: number;
  /** Cantidad total de pasos. */
  total: number;
  onCancel: () => void;
  onBack: () => void;
  onNext: () => void;
  /** El paso actual no está listo para avanzar. */
  nextDisabled?: boolean;
  /** Hay una operación en curso: bloquea todos los botones. */
  busy?: boolean;
  /** Texto del botón principal en el último paso. */
  finishLabel?: string;
  nextLabel?: string;
  /** Texto del botón de la izquierda; por defecto "Cancelar" (y "Cerrar" en el último paso). */
  cancelLabel?: string;
}

/**
 * Botones de un flujo por pasos: Cancelar a la izquierda, Atrás y Siguiente (o el texto final) a la derecha.
 * Va en el `footer` del Stepper o en las acciones del Dialog que lo contiene.
 */
export function WizardFooter({
  step,
  total,
  onCancel,
  onBack,
  onNext,
  nextDisabled = false,
  busy = false,
  finishLabel = 'Finalizar',
  nextLabel = 'Siguiente',
  cancelLabel,
}: WizardFooterProps) {
  const last = step >= total - 1;
  return (
    <div className="flex items-center justify-between gap-3 pt-2">
      <Button type="button" variant="text" onClick={onCancel} disabled={busy}>
        {cancelLabel ?? (last ? 'Cerrar' : 'Cancelar')}
      </Button>
      <div className="flex gap-2">
        {step > 0 && (
          <Button type="button" variant="outlined" onClick={onBack} disabled={busy}>
            Atrás
          </Button>
        )}
        <Button type="button" variant="primary" onClick={onNext} disabled={busy || nextDisabled}>
          {last ? finishLabel : nextLabel}
        </Button>
      </div>
    </div>
  );
}
