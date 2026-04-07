'use client';

import { useState } from 'react';
import { User, DollarSign, CreditCard, MapPin, Users } from 'lucide-react';
import type { SellerDetail } from '../types/seller-detail.types';
import { SellerHeader } from './SellerHeader';
import { SellerInfoSection } from './sections/SellerInfoSection';
import { CommissionSection } from './sections/CommissionSection';
import { BankAccountsSection } from './sections/BankAccountsSection';
import { LocationSection } from './sections/LocationSection';
import { AssignedCustomersSection } from './sections/AssignedCustomersSection';

interface SellerDetailContentProps {
  seller: SellerDetail | null;
  isLoading: boolean;
  onRefresh?: () => Promise<void>;
}

type SectionId = 'info' | 'commission' | 'bank' | 'location' | 'customers';

interface Section {
  id: SectionId;
  label: string;
  icon: React.ReactNode;
  component: React.ComponentType<{ seller: SellerDetail | null; onUpdate?: () => void }>;
}

const sections: Section[] = [
  {
    id: 'info',
    label: 'Información',
    icon: <User size={20} />,
    component: SellerInfoSection,
  },
  {
    id: 'commission',
    label: 'Comisiones',
    icon: <DollarSign size={20} />,
    component: CommissionSection,
  },
  {
    id: 'bank',
    label: 'Datos Bancarios',
    icon: <CreditCard size={20} />,
    component: BankAccountsSection,
  },
  {
    id: 'location',
    label: 'Ubicación',
    icon: <MapPin size={20} />,
    component: LocationSection,
  },
  {
    id: 'customers',
    label: 'Clientes',
    icon: <Users size={20} />,
    component: AssignedCustomersSection,
  },
];

export function SellerDetailContent({ seller, isLoading, onRefresh }: SellerDetailContentProps) {
  const [activeSection, setActiveSection] = useState<SectionId>('info');

  const handleUpdate = async () => {
    console.log('[SellerDetailContent] handleUpdate - Iniciando...');
    console.log('[SellerDetailContent] onRefresh disponible?', !!onRefresh);
    
    if (onRefresh) {
      console.log('[SellerDetailContent] Llamando onRefresh()...');
      await onRefresh();
      console.log('[SellerDetailContent] onRefresh completado');
    } else {
      console.warn('[SellerDetailContent] WARNING: onRefresh no está disponible')
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center text-neutral-600">Cargando información del vendedor...</div>
      </div>
    );
  }

  if (!seller) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center text-neutral-600">No se encontró información del vendedor</div>
      </div>
    );
  }

  const activeComponentData = sections.find((s) => s.id === activeSection);
  const ActiveComponent = activeComponentData?.component;

  return (
    <div className="flex flex-col h-full">
      {/* Header elegante */}
      <SellerHeader seller={seller} />

      {/* Main content: Sidebar + Content */}
      <div className="flex flex-1 overflow-hidden bg-white">
        {/* Sidebar minimalista */}
        <nav className="w-56 border-r border-gray-200 bg-white flex flex-col">
          {/* Sidebar menu */}
          <div className="flex-1 overflow-y-auto">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full text-left px-4 py-3 text-sm font-medium border-l-2 transition-colors ${
                  activeSection === section.id
                    ? 'bg-white border-l-primary text-primary'
                    : 'border-l-transparent text-neutral-700 hover:bg-neutral/50'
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

        {/* Content area */}
        <div className="flex-1 overflow-y-auto p-6 bg-white">
          {activeSection === 'info' ? (
            <div className="max-w-4xl">
              <SellerInfoSection seller={seller} onUpdate={handleUpdate} />
            </div>
          ) : activeSection === 'commission' ? (
            <div className="max-w-4xl">
              <CommissionSection seller={seller} onUpdate={handleUpdate} />
            </div>
          ) : ActiveComponent ? (
            <div className="max-w-4xl">
              <ActiveComponent seller={seller} onUpdate={handleUpdate} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
