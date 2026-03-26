'use client';

import { useState } from 'react';
import { User, CreditCard, MapPin, Building2, Phone } from 'lucide-react';
import type { CustomerDetail } from '../types/customer-detail.types';
import { CustomerHeader } from '@/features/customers/components/sections/CustomerHeader';
import { CustomerInfoSection } from '@/features/customers/components/sections/CustomerInfoSection';
import { CreditInfoSection } from '@/features/customers/components/sections/CreditInfoSection';
import { LocationSection } from '@/features/customers/components/sections/LocationSection';
import { ContactSection } from '@/features/customers/components/sections/ContactSection';

interface CustomerDetailContentProps {
  customer: CustomerDetail | null;
  isLoading: boolean;
}

type SectionId = 'info' | 'credit' | 'location' | 'contact';

interface Section {
  id: SectionId;
  label: string;
  icon: React.ReactNode;
  component: React.ComponentType<{ customer: CustomerDetail | null }>;
}

const sections: Section[] = [
  {
    id: 'info',
    label: 'Información',
    icon: <User size={20} />,
    component: CustomerInfoSection,
  },
  {
    id: 'credit',
    label: 'Crédito',
    icon: <CreditCard size={20} />,
    component: CreditInfoSection,
  },
  {
    id: 'location',
    label: 'Ubicación',
    icon: <MapPin size={20} />,
    component: LocationSection,
  },
  {
    id: 'contact',
    label: 'Contacto',
    icon: <Phone size={20} />,
    component: ContactSection,
  },
];

export function CustomerDetailContent({ customer, isLoading }: CustomerDetailContentProps) {
  const [activeSection, setActiveSection] = useState<SectionId>('info');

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

  const activeComponentData = sections.find((s) => s.id === activeSection);
  const ActiveComponent = activeComponentData?.component;

  return (
    <div className="flex flex-col h-full">
      {/* Header elegante */}
      <CustomerHeader customer={customer} />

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
        <div className="flex-1 overflow-y-auto p-6 bg-neutral">
          {ActiveComponent && (
            <div className="max-w-4xl">
              <ActiveComponent customer={customer} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
