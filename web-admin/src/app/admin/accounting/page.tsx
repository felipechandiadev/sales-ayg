'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function BankingIndexPage() {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    // if no tab specified, redirect to accounts receivable
    const tab = params.get('tab');
    if (!tab) {
      router.replace('/admin/accounting/accounts-receivable?tab=accounts-receivable');
    }
  }, [params, router]);

  return null;
}
