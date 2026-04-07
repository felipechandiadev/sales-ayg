'use client';

import { useState } from 'react';
import Dialog from '@/shared/components/ui/Dialog/Dialog';
import type { Seller } from '../types/seller.types';
import { useSellerDetail } from '../hooks/useSellerDetail';
import { SellerDetailContent } from './SellerDetailContent';

interface SellerDetailDialogProps {
  seller: Seller | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SellerDetailDialog({ seller, isOpen, onClose }: SellerDetailDialogProps) {
  const { seller: sellerDetail, isLoading, refetch, invalidate } = useSellerDetail(isOpen && seller ? seller.id : null);

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Detalle del Vendedor"
      size="custom"
      maxWidth="1000px"
      maxHeight="85vh"
    >
      <SellerDetailContent 
        seller={sellerDetail || null} 
        isLoading={isLoading}
        onRefresh={invalidate}
      />
    </Dialog>
  );
}
