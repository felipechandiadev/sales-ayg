'use client';

/**
 * Cobranza (Payment Collection) Page
 * 5-step wizard for payment processing
 */

import React, { useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { paymentsService } from '@/features/cobranza/services/payments.service';
import { receiptFileName } from '@/features/cobranza/utils/payment-response';
import { Step1SelectCliente } from '@/features/cobranza/components/Step1SelectCliente';
import { Step2SelectCommitment } from '@/features/cobranza/components/Step2SelectCommitment';
import { Step3PaymentInfo } from '@/features/cobranza/components/Step3PaymentInfo';
import { Step4AttachMedia } from '@/features/cobranza/components/Step4AttachMedia';
import { Step5Review } from '@/features/cobranza/components/Step5Review';
import { SuccessPayment } from '@/features/cobranza/components/SuccessPayment';
import { RotateCcw } from 'lucide-react';
import type {
  CobranzaStep,
  PaymentFormState,
  DebtCommitment,
  SuccessPaymentState,
} from '@/features/cobranza/types/cobranza.types';
import { logger } from '@/shared/utils/logger';

export default function CobranzaPage() {
  const { data: session } = useSession();
  const token = session?.user?.accessToken as string | undefined;
  const [currentStep, setCurrentStep] = useState<CobranzaStep>(1);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successState, setSuccessState] = useState<SuccessPaymentState | null>(null);

  const [formData, setFormData] = useState<PaymentFormState>({
    customerId: '',
    customerName: '',
    selectedCommitmentId: '',
    commitmentAmount: 0,
    paymentAmount: 0,
    paymentMethod: 'CASH',
    reference: '',
    notes: '',
    mediaIds: [],
  });

  const [selectedCommitment, setSelectedCommitment] = useState<DebtCommitment | null>(
    null
  );

  // Step 1: Client Selection
  const handleClienteSelect = useCallback((clienteId: string) => {
    setFormData(prev => ({
      ...prev,
      customerId: clienteId,
      selectedCommitmentId: '', // Reset commitment when client changes
      commitmentAmount: 0,
      paymentAmount: 0,
    }));
  }, []);

  const handleStep1Next = useCallback(() => {
    if (formData.customerId) {
      setCurrentStep(2);
    }
  }, [formData.customerId]);

  // Step 2: Commitment Selection
  const handleCommitmentSelect = useCallback((commitment: DebtCommitment) => {
    setSelectedCommitment(commitment);
    setFormData(prev => ({
      ...prev,
      selectedCommitmentId: commitment.id,
      commitmentAmount: commitment.amount,
      paymentAmount: commitment.amount, // Default to full payment
      customerName: commitment.customerName,
    }));
  }, []);

  const handleStep2Next = useCallback(() => {
    if (selectedCommitment) {
      setCurrentStep(3);
    }
  }, [selectedCommitment]);

  // Step 3: Payment Info
  const handlePaymentFormChange = useCallback(
    (data: {
      paymentAmount: number;
      paymentMethod: string;
      reference: string;
      notes: string;
    }) => {
      setFormData(prev => ({
        ...prev,
        paymentAmount: data.paymentAmount,
        paymentMethod: data.paymentMethod as any,
        reference: data.reference,
        notes: data.notes,
      }));
    },
    []
  );

  const handleStep3Next = useCallback(() => {
    if (formData.paymentAmount > 0 && formData.reference) {
      setCurrentStep(4);
    }
  }, [formData.paymentAmount, formData.reference]);

  // Step 4: Media Upload
  const handleMediaFilesSelected = useCallback((mediaIds: string[]) => {
    setFormData(prev => ({
      ...prev,
      mediaIds,
    }));
  }, []);

  const handleStep4Next = useCallback(() => {
    setCurrentStep(5);
  }, []);

  // Step 5: Review
  const handlePaymentSuccess = useCallback(({ paymentId, receiptNumber, remainingBalance }: { paymentId: string; receiptNumber?: string; remainingBalance?: number }) => {
    setSuccessState({
      paymentId,
      receiptNumber,
      amount: formData.paymentAmount,
      customerName: formData.customerName,
      transactionDocumentNumber: selectedCommitment?.transactionDocumentNumber || '',
      isPartialPayment: formData.paymentAmount < formData.commitmentAmount,
      remainingBalance,
    });
    setShowSuccess(true);
  }, [formData, selectedCommitment]);

  // Navigation
  const handlePrevious = useCallback(() => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as CobranzaStep);
    }
  }, [currentStep]);

  const handleReset = useCallback(() => {
    setCurrentStep(1);
    setFormData({
      customerId: '',
      customerName: '',
      selectedCommitmentId: '',
      commitmentAmount: 0,
      paymentAmount: 0,
      paymentMethod: 'CASH',
      reference: '',
      notes: '',
      mediaIds: [],
    });
    setSelectedCommitment(null);
    setShowSuccess(false);
    setSuccessState(null);
  }, []);

  const handleDownloadReceipt = useCallback(async () => {
    if (!successState?.paymentId || !token) return;
    try {
      const blob = await paymentsService.downloadReceipt(successState.paymentId, token);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = receiptFileName(successState.receiptNumber);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      logger.info('Receipt download failed', err);
      window.alert(err instanceof Error ? err.message : 'No se pudo descargar el recibo');
    }
  }, [successState, token]);

  // Progress indicator
  const progressPercentage = (currentStep / 5) * 100;

  if (showSuccess && successState) {
    return (
      <SuccessPayment
        payment={successState}
        onClose={handleReset}
        onDownloadReceipt={handleDownloadReceipt}
      />
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 pb-12">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900">Cobranza</h1>
              <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">
                Paso {currentStep} de 5
              </p>
            </div>
            {currentStep > 1 && (
              <button
                onClick={handleReset}
                className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                title="Comenzar de nuevo"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-blue-600 to-blue-400 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Step 1: Select Cliente */}
        {currentStep === 1 && (
          <Step1SelectCliente
            selectedClienteId={formData.customerId}
            onClienteSelect={handleClienteSelect}
            onNext={handleStep1Next}
          />
        )}

        {/* Step 2: Select Commitment */}
        {currentStep === 2 && (
          <Step2SelectCommitment
            customerId={formData.customerId}
            customerName={formData.customerName || 'No seleccionado'}
            selectedCommitmentId={selectedCommitment?.id}
            onCommitmentSelect={handleCommitmentSelect}
            onNext={handleStep2Next}
            onPrevious={handlePrevious}
          />
        )}

        {/* Step 3: Payment Info */}
        {currentStep === 3 && selectedCommitment && (
          <Step3PaymentInfo
            commitmentAmount={formData.commitmentAmount}
            transactionDocumentNumber={selectedCommitment.transactionDocumentNumber}
            formData={{
              paymentAmount: formData.paymentAmount,
              paymentMethod: formData.paymentMethod,
              reference: formData.reference,
              notes: formData.notes,
            }}
            onFormChange={handlePaymentFormChange}
            onNext={handleStep3Next}
            onPrevious={handlePrevious}
          />
        )}

        {/* Step 4: Attach Media */}
        {currentStep === 4 && (
          <Step4AttachMedia
            onMediaFilesSelected={handleMediaFilesSelected}
            onNext={handleStep4Next}
            onPrevious={handlePrevious}
          />
        )}

        {/* Step 5: Review */}
        {currentStep === 5 && selectedCommitment && (
          <Step5Review
            customer={{
              id: formData.customerId,
              name: formData.customerName,
            }}
            commitment={selectedCommitment}
            paidAmount={formData.paymentAmount}
            paymentMethod={formData.paymentMethod}
            reference={formData.reference}
            notes={formData.notes}
            onPrevious={handlePrevious}
            onSuccess={handlePaymentSuccess}
          />
        )}
      </div>
    </main>
  );
}
