"use client";

import { useMemo, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Alert } from '@felipechandiadev/ui';
import { DotProgress } from '@felipechandiadev/ui';
import { TextField } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import { useSellers } from '../hooks/useSellers';
import SellerCard from './SellerCard';
import { SellerDetailDialog } from './SellerDetailDialog';
import { matchSellerBySearch } from '../utils/seller.utils';
import type { Seller } from '../types/seller.types';
import { sellersService } from '../services/sellers.service';
import UpdateSellerCommissionDialog from './UpdateSellerCommissionDialog';
import { Search } from 'lucide-react';

export function SellersPage() {
  const { sellers, isLoading, error, refetch } = useSellers();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedSeller, setSelectedSeller] = useState<Seller | null>(null);
  const [openCommissionDialog, setOpenCommissionDialog] = useState(false);
  const [openDetailDialog, setOpenDetailDialog] = useState(false);
  const [_isPending, startTransition] = useTransition();

  const filteredRows = useMemo(() => {
    return sellers.filter((seller) => matchSellerBySearch(seller.user, search));
  }, [sellers, search]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setSearch(value);

    startTransition(() => {
      const params = new URLSearchParams(searchParams);

      if (value) {
        params.set('search', value);
      } else {
        params.delete('search');
      }

      router.replace(`/admin/sellers?${params.toString()}`);
    });
  };

  if (isLoading) {
    return (
      <div className="w-full flex items-center justify-center py-8">
        <DotProgress />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error">
        No se pudo cargar la lista de vendedores.
      </Alert>
    );
  }

  const handleOpenEditCommission = (seller: Seller) => {
    setSelectedSeller(seller);
    setOpenCommissionDialog(true);
  };

  const handleOpenDetail = (seller: Seller) => {
    setSelectedSeller(seller);
    setOpenDetailDialog(true);
  };

  const handleUpdateCommission = async (
    sellerId: string,
    data: { commissionType?: 'SALES' | 'COLLECTION'; commissionPercentage?: number }
  ) => {
    await sellersService.updateSellerCommission(sellerId, data);
    await refetch();
  };

  return (
    <>
      {/* Header con búsqueda */}
      <div className="flex items-center justify-between mb-6 gap-4">
        <IconButton
          icon="Plus" ariaLabel="Agregar vendedor"
          variant="ghost"
          title="Crear Vendedor (próximamente)"
          disabled
        />

        <div className="w-full max-w-sm">
          <TextField
            label="Buscar"
            value={search}
            onChange={handleSearchChange}
            placeholder="Buscar por nombre, email o DNI"
            startAdornment={<Search size={20} />}
          />
        </div>
      </div>

      {/* Grid de tarjetas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
        {filteredRows && filteredRows.length > 0 ? (
          filteredRows.map((seller) => (
            <SellerCard
              key={seller.id}
              seller={seller}
              onViewDetail={handleOpenDetail}
              dataTestId={`seller-card-${seller.id}`}
            />
          ))
        ) : (
          <div className="col-span-full text-center py-12">
            <p className="text-neutral-600">No hay vendedores</p>
          </div>
        )}
      </div>

      {selectedSeller && (
        <>
          <UpdateSellerCommissionDialog
            open={openCommissionDialog}
            onClose={() => setOpenCommissionDialog(false)}
            seller={selectedSeller}
            onSubmit={handleUpdateCommission}
          />

          <SellerDetailDialog
            seller={selectedSeller}
            isOpen={openDetailDialog}
            onClose={() => setOpenDetailDialog(false)}
          />
        </>
      )}
    </>
  );
}

export default SellersPage;
