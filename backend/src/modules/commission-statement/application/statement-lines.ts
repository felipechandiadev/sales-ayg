import { CommissionDoc, CommissionRule, PlanSnapshot, ruleAt } from '../../seller/application/commission-calculator.service';
import { CommissionType } from '../../seller/domain/seller.entity';
import { GoalMetric } from '../../seller/domain/seller-goal.entity';
import { StatementLineKind } from '../domain/commission-statement.entity';

export interface DocLineDraft {
  kind: StatementLineKind;
  transactionId: string | null;
  documentNumber: string | null;
  documentDate: Date;
  /** Aporte neto a la base, con signo. */
  net: number;
  /** Comisión de la línea; null cuando rige un plan escalonado. */
  commissionAmount: number | null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Aporte de un documento a la base según el tipo de comisión: ventas suman, notas de crédito restan, cobros suman. */
function signedNet(doc: CommissionDoc, type: CommissionType): number {
  if (type === CommissionType.COLLECTION) return doc.kind === 'PAYMENT' ? doc.net : 0;
  if (doc.kind === 'SALE') return doc.net;
  if (doc.kind === 'CREDIT_NOTE') return -doc.net;
  return 0;
}

/**
 * Detalle por documento de una liquidación. Solo aparecen los documentos que cuentan para la comisión.
 * Sin plan, cada línea lleva su comisión con la regla vigente en su fecha; con plan, los tramos se aplican al
 * total del mes, así que las líneas no llevan comisión propia.
 */
export function buildDocLines(docs: CommissionDoc[], rules: CommissionRule[], snapshot: PlanSnapshot | null): DocLineDraft[] {
  const lines: DocLineDraft[] = [];
  for (const doc of docs) {
    const rule = ruleAt(rules, doc.at);
    const type = snapshot ? (snapshot.metric === GoalMetric.COLLECTION ? CommissionType.COLLECTION : CommissionType.SALES) : rule.type;
    const net = signedNet(doc, type);
    if (net === 0) continue;
    lines.push({
      kind: doc.kind as StatementLineKind,
      transactionId: doc.transactionId ?? null,
      documentNumber: doc.documentNumber ?? null,
      documentDate: doc.at,
      net,
      commissionAmount: snapshot ? null : round2((net * rule.percentage) / 100),
    });
  }
  return lines;
}

export interface AdjustmentCandidate {
  sourceStatementId: string;
  sourceDocumentNumber: string;
  sourcePeriod: string;
  /** Lo que la liquidación anterior debería valer hoy menos lo que se aprobó, menos lo ya ajustado. */
  delta: number;
}

export interface AppliedAdjustment extends AdjustmentCandidate {
  /** Lo que realmente se aplica a esta liquidación. */
  amount: number;
}

/**
 * Aplica ajustes de liquidaciones anteriores sin dejar el total del mes bajo cero. Lo que no cabe se queda sin
 * aplicar, y como se calcula contra lo ya ajustado, vuelve a aparecer en la liquidación siguiente.
 */
export function applyAdjustments(
  commissionAmount: number,
  candidates: AdjustmentCandidate[],
): { applied: AppliedAdjustment[]; total: number } {
  let running = commissionAmount;
  const applied: AppliedAdjustment[] = [];
  for (const candidate of [...candidates].sort((a, b) => a.sourcePeriod.localeCompare(b.sourcePeriod))) {
    if (candidate.delta === 0) continue;
    const amount = candidate.delta > 0 ? candidate.delta : Math.max(candidate.delta, -running);
    if (amount === 0) continue;
    running += amount;
    applied.push({ ...candidate, amount });
  }
  return { applied, total: applied.reduce((sum, a) => sum + a.amount, 0) };
}
