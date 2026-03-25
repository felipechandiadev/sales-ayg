'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AccountingIndexPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to first accounting tab
    router.replace('/admin/accounting/accounts-receivable');
  }, [router]);

  return null;
}
