'use client';

import { useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TextField } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import UnitCard from './UnitCard';
import CreateUnitDialog from './CreateUnitDialog';
import { Unit } from '../types/unit.types';
import { updateUnitAction } from '../actions/units.action';
import { Search } from 'lucide-react';

interface UnitListProps {
  units: Unit[];
}

const UnitList: React.FC<UnitListProps> = ({ units }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [_isPending, startTransition] = useTransition();
  const [pendingMap, setPendingMap] = useState<Record<string, boolean>>({});

  const handleToggleActive = async (id: string, checked: boolean) => {
    setPendingMap((m) => ({ ...m, [id]: true }));
    try {
      await updateUnitAction(id, { active: checked });
      router.refresh();
    } catch (err) {
      console.error('toggle active error', err);
    } finally {
      setPendingMap((m) => ({ ...m, [id]: false }));
    }
  };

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

      router.replace(`/admin/catalog/units?${params.toString()}`);
    });
  };

  // Filter units by local search
  const filteredUnits = (Array.isArray(units) ? units : []).filter((unit) => {
    const searchLower = search.toLowerCase();
    return (
      unit.name.toLowerCase().includes(searchLower) ||
      unit.symbol.toLowerCase().includes(searchLower) ||
      unit.dimension.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="w-full">
      {/* Header with search and add button */}
      <div className="flex items-center justify-between mb-6 gap-4">
        <IconButton
          icon="Plus" ariaLabel="Agregar unidad"
          variant="ghost"
          onClick={() => setOpenCreateDialog(true)}
          title="Crear Unidad"
        />

        <div className="w-full max-w-sm">
          <TextField
            label="Buscar"
            value={search}
            onChange={handleSearchChange}
            placeholder="Buscar"
            startAdornment={<Search size={20} />}
          />
        </div>
      </div>

      {/* Units grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
        {filteredUnits && filteredUnits.length > 0 ? (
          filteredUnits.map((unit) => (
            <UnitCard
              key={unit.id}
              unit={unit}
              allUnits={units}
              dataTestId={`unit-card-${unit.id}`}
              onToggleActive={(checked) => handleToggleActive(unit.id, checked)}
              pending={pendingMap[unit.id] || false}
            />
          ))
        ) : (
          <div className="col-span-full text-center text-neutral-500 py-12">
            {search ? `No hay coincidencias para "${search}"` : 'No hay unidades para mostrar'}
          </div>
        )}
      </div>

      {/* CreateUnitDialog */}
      <CreateUnitDialog
        open={openCreateDialog}
        onClose={() => setOpenCreateDialog(false)}
        allUnits={units}
      />
    </div>
  );
};

export default UnitList;
