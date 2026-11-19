export interface PlanTier {
  /** Cumplimiento de la meta (%) desde el que rige el tramo, inclusive. */
  fromPercent: number;
  /** Porcentaje de comisión del tramo. */
  percentage: number;
}

export interface TieredResult {
  /** Comisión en pesos, con el bono si corresponde. Nunca negativa. */
  amount: number;
  /** base / meta, en %. */
  attainmentPercent: number;
  bonusApplied: boolean;
}

/**
 * Comisión de un plan escalonado con tramos marginales: cada tramo paga su % solo sobre la parte de la base
 * que cae entre su inicio y el inicio del siguiente (el último no tiene tope). Los límites de los tramos son
 * % de la meta, así que se convierten a pesos con `target`.
 *
 * Ejemplo con meta 1.000: tramos 0% -> 1%, 80% -> 2%, 100% -> 3%. Una base de 1.200 paga
 * 800 x 1% + 200 x 2% + 200 x 3% = 18.
 *
 * Sin meta (target <= 0) o con base <= 0 no hay comisión por tramos.
 */
export function computeTiered(input: { base: number; target: number; tiers: PlanTier[]; bonusAmount: number }): TieredResult {
  const { base, target, bonusAmount } = input;
  const tiers = [...input.tiers].sort((a, b) => a.fromPercent - b.fromPercent);
  if (!(target > 0) || !(base > 0) || tiers.length === 0) {
    return { amount: 0, attainmentPercent: target > 0 ? Math.round((base / target) * 1000) / 10 : 0, bonusApplied: false };
  }

  let raw = 0;
  for (let i = 0; i < tiers.length; i++) {
    const lower = (target * tiers[i].fromPercent) / 100;
    const upper = i + 1 < tiers.length ? (target * tiers[i + 1].fromPercent) / 100 : Infinity;
    const slice = Math.min(base, upper) - lower;
    if (slice > 0) raw += (slice * tiers[i].percentage) / 100;
  }

  const attainmentPercent = Math.round((base / target) * 1000) / 10;
  const bonusApplied = bonusAmount > 0 && base >= target;
  return { amount: Math.round(raw) + (bonusApplied ? bonusAmount : 0), attainmentPercent, bonusApplied };
}

/** Un plan es válido si parte en 0%, sus tramos crecen estrictamente y los % están entre 0 y 100. */
export function validateTiers(tiers: PlanTier[]): string | null {
  if (tiers.length === 0) return 'El plan necesita al menos un tramo';
  if (tiers.length > 8) return 'Un plan puede tener hasta 8 tramos';
  const sorted = [...tiers].sort((a, b) => a.fromPercent - b.fromPercent);
  if (sorted[0].fromPercent !== 0) return 'El primer tramo debe partir en 0% de cumplimiento';
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].fromPercent === sorted[i - 1].fromPercent) return 'Dos tramos no pueden partir en el mismo cumplimiento';
  }
  for (const tier of sorted) {
    if (tier.fromPercent < 0 || tier.fromPercent > 1000) return 'El cumplimiento de un tramo debe estar entre 0% y 1000%';
    if (tier.percentage < 0 || tier.percentage > 100) return 'El porcentaje de un tramo debe estar entre 0% y 100%';
  }
  return null;
}
