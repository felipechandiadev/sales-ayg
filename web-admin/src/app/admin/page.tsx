import Link from 'next/link';
import { getDashboardAction, type CommissionDashboard } from '@/features/commission-dashboard/actions/commission-dashboard.actions';
import { getStatementsAction, type CommissionStatement } from '@/features/commission-statements/actions/commission-statements.actions';
import { formatAmount, periodLabel, shiftPeriod } from '@/features/seller-goals/goal-format';

export const dynamic = 'force-dynamic';

/** Mes actual (YYYY-MM) en hora de Santiago. */
function currentPeriod(): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit' }).formatToParts(new Date());
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  return `${year}-${month}`;
}

const clp = (value: number) => formatAmount('SALES', value);

function Card({ title, value, hint, href, tone = 'default' }: { title: string; value: string; hint?: string; href?: string; tone?: 'default' | 'warn' }) {
  const body = (
    <div className={`h-full rounded-lg border p-4 ${tone === 'warn' ? 'border-amber-300 bg-amber-50' : 'border-primary/20 bg-background'}`}>
      <p className="text-sm text-foreground/70">{title}</p>
      <p className="mt-1 text-2xl font-bold text-primary">{value}</p>
      {hint && <p className="mt-1 text-xs text-foreground/60">{hint}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block hover:opacity-90">
      {body}
    </Link>
  ) : (
    body
  );
}

export default async function AdminPage() {
  const period = currentPeriod();
  const previous = shiftPeriod(period, -1);

  const [dashboard, statements] = await Promise.all([
    getDashboardAction(period).catch((): CommissionDashboard | null => null),
    getStatementsAction(previous).catch((): CommissionStatement[] | null => null),
  ]);

  const drafts = statements?.filter((s) => s.status === 'DRAFT').length ?? 0;
  const approved = statements?.filter((s) => s.status === 'APPROVED').length ?? 0;
  const closePending = statements === null ? null : statements.length === 0 || drafts > 0 || approved > 0;
  const closeHint =
    statements === null
      ? undefined
      : statements.length === 0
        ? 'Aún no se generan las liquidaciones'
        : `${drafts} por aprobar · ${approved} por pagar`;

  const summary = dashboard?.summary;
  const atRisk = dashboard?.sellers.filter((s) => s.health === 'AT_RISK' || s.health === 'BEHIND') ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-6">
      <div>
        <h1 className="text-2xl font-bold text-primary">Panel de administración</h1>
        <p className="text-sm text-foreground/70">Resumen de {periodLabel(period)}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          title="Ventas netas del mes"
          value={summary ? clp(summary.netSales) : '—'}
          hint={summary?.salesGrowthPercent != null ? `${summary.salesGrowthPercent > 0 ? '+' : ''}${summary.salesGrowthPercent.toFixed(1)}% vs mes anterior` : undefined}
          href="/admin/sellers/performance"
        />
        <Card
          title="Comisiones del mes"
          value={summary ? clp(summary.commission) : '—'}
          hint={summary?.commissionRatePercent != null ? `${summary.commissionRatePercent.toFixed(1)}% de las ventas netas` : undefined}
          href="/admin/sellers/performance"
        />
        <Card
          title="Metas en riesgo"
          value={summary ? String(summary.goalsAtRisk + summary.goalsBehind) : '—'}
          hint={summary ? `${summary.goalsAchieved} de ${summary.goalsTotal} cumplidas` : undefined}
          href="/admin/sellers/goals"
          tone={summary && summary.goalsAtRisk + summary.goalsBehind > 0 ? 'warn' : 'default'}
        />
        <Card
          title={`Cierre de ${periodLabel(previous)}`}
          value={closePending === null ? '—' : closePending ? 'Pendiente' : 'Al día'}
          hint={closeHint}
          href="/admin/sellers/statements"
          tone={closePending ? 'warn' : 'default'}
        />
      </div>

      {atRisk.length > 0 && (
        <div className="rounded-lg border border-primary/20 bg-background p-4">
          <h2 className="mb-2 font-bold text-primary">Vendedores que necesitan atención</h2>
          <ul className="divide-y divide-border text-sm">
            {atRisk.map((s) => (
              <li key={s.sellerId} className="flex justify-between py-2">
                <span>{s.sellerName}</span>
                <span className="text-foreground/70">{s.health === 'BEHIND' ? 'Va atrasado' : 'En riesgo'}</span>
              </li>
            ))}
          </ul>
          <Link href="/admin/sellers/performance" className="mt-2 inline-block text-sm text-primary underline">
            Ver desempeño
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link href="/admin/sellers/statements" className="rounded-lg border border-primary/20 p-4 hover:bg-primary/5">
          Cerrar el mes
        </Link>
        <Link href="/admin/sellers/goals" className="rounded-lg border border-primary/20 p-4 hover:bg-primary/5">
          Definir metas
        </Link>
        <Link href="/admin/transactions" className="rounded-lg border border-primary/20 p-4 hover:bg-primary/5">
          Transacciones de venta
        </Link>
      </div>
    </div>
  );
}
