import { Unit } from '../types/unit.types';
import UnitCard from './UnitCard';

interface UnitListProps {
  units: Unit[];
}

export default function UnitList({ units }: UnitListProps) {
  const safeUnits = Array.isArray(units) ? units : [];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
      {safeUnits.length > 0 ? (
        safeUnits.map((unit) => <UnitCard key={unit.id} unit={unit} />)
      ) : (
        <div className="col-span-full text-center text-neutral-500 py-12">
          No hay unidades para mostrar
        </div>
      )}
    </div>
  );
}
