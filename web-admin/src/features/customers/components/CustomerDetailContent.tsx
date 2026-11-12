'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { User, CreditCard, ContactRound, Wallet, History } from 'lucide-react';
import type { CustomerDetail } from '../types/customer-detail.types';
import type { CustomerPendingCommitment } from '../types/customer-summary.types';
import type { Customer } from '../types/customer.types';
import { CustomerHeader } from '@/features/customers/components/sections/CustomerHeader';
import { CustomerInfoSection } from '@/features/customers/components/sections/CustomerInfoSection';
import { CreditInfoSection } from '@/features/customers/components/sections/CreditInfoSection';
import { DataSection } from '@/features/customers/components/sections/DataSection';
import { CollectionsSection } from '@/features/customers/components/sections/CollectionsSection';
import { ActivitySection } from '@/features/customers/components/sections/ActivitySection';
import { useCustomerSummary } from '../hooks/useCustomerSummary';
import UpdateCustomerDialog from './UpdateCustomerDialog';
import { RegisterPaymentDialog } from './RegisterPaymentDialog';

interface CustomerDetailContentProps {
  customer: CustomerDetail | null;
  isLoading: boolean;
  /** Inside the dialog the statement is a link to the full page; on the page itself it is a print button. */
  mode?: 'dialog' | 'page';
}

type SectionId = 'collections' | 'activity' | 'info' | 'credit' | 'data';

interface SectionContext {
  customer: CustomerDetail | null;
  summary: ReturnType<typeof useCustomerSummary>['summary'];
  summaryLoading: boolean;
  summaryError: Error | null;
  onRegisterPayment: (commitment: CustomerPendingCommitment) => void;
}

interface Section {
  id: SectionId;
  label: string;
  icon: React.ReactNode;
  render: (ctx: SectionContext) => React.ReactNode;
}

const sections: Section[] = [
  {
    id: 'collections',
    label: 'Cobranza',
    icon: <Wallet size={20} />,
    render: ({ summary, summaryLoading, summaryError, onRegisterPayment }) => (
      <CollectionsSection
        summary={summary}
        isLoading={summaryLoading}
        error={summaryError}
        onRegisterPayment={onRegisterPayment}
      />
    ),
  },
  {
    id: 'activity',
    label: 'Actividad',
    icon: <History size={20} />,
    render: ({ summary, summaryLoading, summaryError }) => (
      <ActivitySection summary={summary} isLoading={summaryLoading} error={summaryError} />
    ),
  },
  {
    id: 'info',
    label: 'Información',
    icon: <User size={20} />,
    render: ({ customer }) => <CustomerInfoSection customer={customer} />,
  },
  {
    id: 'credit',
    label: 'Crédito',
    icon: <CreditCard size={20} />,
    render: ({ customer }) => <CreditInfoSection customer={customer} />,
  },
  {
    id: 'data',
    label: 'Datos',
    icon: <ContactRound size={20} />,
    render: ({ customer }) => <DataSection customer={customer} />,
  },
];

const actionButton =
  'rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50';

export function CustomerDetailContent({ customer, isLoading, mode = 'dialog' }: CustomerDetailContentProps) {
  const [activeSection, setActiveSection] = useState<SectionId>('collections');
  const [openEdit, setOpenEdit] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<CustomerPendingCommitment | null>(null);
  const { summary, isLoading: summaryLoading, error: summaryError } = useCustomerSummary(customer?.id ?? null);
  const queryClient = useQueryClient();
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center text-neutral-600">Cargando información del cliente...</div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center text-neutral-600">No se encontró información del cliente</div>
      </div>
    );
  }

  const customerId = customer.id;

  /** Refreshes this detail and the customers list behind it after an edit or a payment. */
  const refreshAfterChange = () => {
    queryClient.invalidateQueries({ queryKey: ['customerDetail', customerId] });
    queryClient.invalidateQueries({ queryKey: ['customerSummary', customerId] });
    router.refresh();
  };

  const activeSectionData = sections.find((s) => s.id === activeSection);

  return (
    <div className="flex flex-col h-full">
      <CustomerHeader customer={customer} summary={summary} />

      {customerId && (
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-white px-6 py-2 print:hidden">
          <button type="button" className={actionButton} onClick={() => setOpenEdit(true)}>
            Editar crédito
          </button>
          {mode === 'dialog' ? (
            <Link href={`/admin/customers/${customerId}`} className={actionButton}>
              Estado de cuenta
            </Link>
          ) : (
            <button type="button" className={actionButton} onClick={() => window.print()}>
              Imprimir estado de cuenta
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row flex-1 min-h-0 overflow-hidden bg-white">
        <nav className="w-full sm:w-56 border-b sm:border-b-0 sm:border-r border-gray-200 bg-white flex flex-col print:hidden">
          <div className="flex overflow-x-auto sm:flex-col sm:overflow-y-auto sm:flex-1">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`shrink-0 sm:w-full text-left px-4 py-3 text-sm font-medium border-b-2 sm:border-b-0 sm:border-l-2 transition-colors ${
                  activeSection === section.id
                    ? 'bg-white border-b-primary sm:border-b-transparent sm:border-l-primary text-primary'
                    : 'border-b-transparent sm:border-l-transparent text-neutral-700 hover:bg-neutral/50'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="text-neutral-600">{section.icon}</span>
                  <span>{section.label}</span>
                </span>
              </button>
            ))}
          </div>
        </nav>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-neutral">
          {activeSectionData && (
            <div className="max-w-4xl">
              {activeSectionData.render({
                customer,
                summary,
                summaryLoading,
                summaryError,
                onRegisterPayment: setPaymentTarget,
              })}
            </div>
          )}
        </div>
      </div>

      {/* Portal: when this view lives inside the detail Dialog, nested dialogs would otherwise
          stay trapped in its stacking context and render behind it. */}
      {customerId &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <UpdateCustomerDialog
              open={openEdit}
              onClose={() => setOpenEdit(false)}
              customer={customer as Customer}
              onUpdated={refreshAfterChange}
            />
            <RegisterPaymentDialog
              open={paymentTarget !== null}
              onClose={() => setPaymentTarget(null)}
              customerId={customerId}
              commitment={paymentTarget}
              onRegistered={refreshAfterChange}
            />
          </>,
          document.body,
        )}
    </div>
  );
}
