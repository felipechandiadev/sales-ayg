'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function SalesIndexPage() {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const tab = params.get('tab');
    if (!tab) {
      router.replace('/admin/sales/sale-notes?tab=sale-notes');
    }
  }, [params, router]);

  return null;
}
