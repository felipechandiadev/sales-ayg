'use client';

import type { CustomerDetail } from '../../types/customer-detail.types';
import { LocationSection } from './LocationSection';
import { ContactSection } from './ContactSection';

interface DataSectionProps {
  customer: CustomerDetail | null;
}

/** Ubicación y Contacto en una sola pestaña: son datos cortos que se consultan juntos. */
export function DataSection({ customer }: DataSectionProps) {
  return (
    <div className="space-y-8">
      <ContactSection customer={customer} />
      <LocationSection customer={customer} />
    </div>
  );
}
