'use client';

export default function AuditPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Auditoría</h1>
          <p className="text-neutral-600">Registro de auditoría del sistema</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary/10 mb-4">
          <span className="text-2xl">⏱️</span>
        </div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Próximamente</h2>
        <p className="text-neutral-600 max-w-md mx-auto">
          La funcionalidad de auditoría estará disponible pronto. 
          Aquí podrás ver el log de todas las acciones realizadas en el sistema.
        </p>
      </div>
    </div>
  );
}
