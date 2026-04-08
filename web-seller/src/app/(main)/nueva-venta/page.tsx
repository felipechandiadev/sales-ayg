'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Step1SelectCliente } from '@/features/nueva-venta/components/Step1SelectCliente';
import { Step2AttachMedia } from '@/features/nueva-venta/components/Step2AttachMedia';
import { Step2SelectProducts } from '@/features/nueva-venta/components/Step2SelectProducts';
import { Step3Review } from '@/features/nueva-venta/components/Step3Review';
import { SuccessModal } from '@/shared/components/SuccessModal';

export interface VentaWizardState {
  clienteId: string | null;
  productos: Array<{
    productoId: string;
    cantidad: number;
    precioUnitario: number;
  }>;
  mediaFiles?: File[];
  notas?: string;
}

export default function NuevaVentaPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [showSuccess, setShowSuccess] = useState(false);
  const [venta, setVenta] = useState<VentaWizardState>({
    clienteId: null,
    productos: [],
  });

  const handleNextStep = () => {
    if (step === 1 && venta.clienteId) {
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3 && venta.productos.length > 0) {
      setStep(4);
    }
  };

  const handlePrevStep = () => {
    if (step > 1) {
      setStep((step - 1) as 1 | 2 | 3 | 4);
    }
  };

  const handleMediaFilesSelected = (files: File[]) => {
    setVenta(prev => ({ ...prev, mediaFiles: files }));
  };

  const handleSubmitVenta = async (notaVentaId: string) => {
    // Note has been successfully created by Step3Review
    console.log('[NuevaVentaPage] Nota de venta creada:', notaVentaId);
    // Simulate a small delay before showing success
    await new Promise(resolve => setTimeout(resolve, 500));
    setShowSuccess(true);
  };

  const handleShareSuccess = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Nota de Venta',
          text: 'He generado una nota de venta en Sales AYG',
          url: window.location.href,
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    }
  };

  if (showSuccess) {
    return (
      <SuccessModal
        type="NOTA DE VENTA EXITOSA"
        onClose={() => router.push('/home')}
        onShare={handleShareSuccess}
        showShare={true}
      />
    );
  }

  return (
    <>
      <main className="p-6 pb-32">
        {/* Progress bar */}
        <div className="flex gap-2 mb-8">
          {[1, 2, 3, 4].map(s => (
            <div
              key={s}
              className={`flex-1 h-2 rounded-full transition-all ${
                s <= step ? 'bg-blue-600' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        {/* Step counter */}
        <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-3 -mt-2">
          Paso {step} de 4
        </p>

        {/* Steps */}
        {step === 1 && (
          <Step1SelectCliente
            venta={venta}
            onClienteSelect={clienteId =>
              setVenta(prev => ({ ...prev, clienteId }))
            }
            onNext={handleNextStep}
          />
        )}

        {step === 2 && (
          <Step2AttachMedia
            venta={venta}
            onMediaFilesSelected={handleMediaFilesSelected}
            onNext={handleNextStep}
            onPrev={handlePrevStep}
          />
        )}

        {step === 3 && (
          <Step2SelectProducts
            venta={venta}
            onProductosChange={productos =>
              setVenta(prev => ({ ...prev, productos }))
            }
            onNext={handleNextStep}
            onPrev={handlePrevStep}
          />
        )}

        {step === 4 && (
          <Step3Review
            venta={venta}
            onNotasChange={notas => setVenta(prev => ({ ...prev, notas }))}
            onSubmit={handleSubmitVenta}
            onPrev={handlePrevStep}
          />
        )}
      </main>
    </>
  );
}
