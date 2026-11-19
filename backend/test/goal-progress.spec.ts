import { describe, it, expect } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { DateTime } from 'luxon';
import {
  evaluateGoal,
  reachedMilestone,
  actualFor,
  assertPeriod,
  currentPeriod,
  periodRange,
} from '../src/modules/seller/application/goal-progress.service';
import { GoalMetric } from '../src/modules/seller/domain/seller-goal.entity';
import { goalMilestoneMessage } from '../src/modules/notification/application/notify-goal-milestone.service';

const at = (iso: string) => DateTime.fromISO(iso, { zone: 'America/Santiago' });

describe('evaluateGoal', () => {
  const period = '2026-11'; // 30 días

  it('projects the month end from the daily pace', () => {
    // día 10: 300 de 1000 -> ritmo 30/día -> 900 al cierre
    const r = evaluateGoal({ actual: 300, target: 1000, period }, at('2026-11-10T12:00:00'));
    expect(r).toMatchObject({ percent: 30, projected: 900, projectedPercent: 90, daysElapsed: 10, daysInMonth: 30, status: 'AT_RISK' });
  });

  it('is ON_TRACK when the projection reaches the goal', () => {
    expect(evaluateGoal({ actual: 400, target: 1000, period }, at('2026-11-10T12:00:00')).status).toBe('ON_TRACK');
  });

  it('is BEHIND when the projection is under 80%', () => {
    expect(evaluateGoal({ actual: 200, target: 1000, period }, at('2026-11-10T12:00:00')).status).toBe('BEHIND');
  });

  it('is ACHIEVED as soon as the goal is reached, even early in the month', () => {
    expect(evaluateGoal({ actual: 1000, target: 1000, period }, at('2026-11-03T12:00:00')).status).toBe('ACHIEVED');
  });

  it('does not divide by zero on the first day', () => {
    const r = evaluateGoal({ actual: 100, target: 1000, period }, at('2026-11-01T00:30:00'));
    expect(r.daysElapsed).toBe(1);
    expect(r.projected).toBe(3000);
  });

  it('closed month: ACHIEVED or MISSED, no projection', () => {
    expect(evaluateGoal({ actual: 1200, target: 1000, period }, at('2026-12-02T12:00:00')).status).toBe('ACHIEVED');
    const missed = evaluateGoal({ actual: 900, target: 1000, period }, at('2026-12-02T12:00:00'));
    expect(missed).toMatchObject({ status: 'MISSED', projected: 900, daysElapsed: 30 });
  });

  it('future month: NOT_STARTED', () => {
    expect(evaluateGoal({ actual: 0, target: 1000, period: '2027-01' }, at('2026-11-10T12:00:00')).status).toBe('NOT_STARTED');
  });
});

describe('reachedMilestone', () => {
  it('returns the highest milestone reached', () => {
    expect(reachedMilestone(0)).toBe(0);
    expect(reachedMilestone(49.9)).toBe(0);
    expect(reachedMilestone(50)).toBe(50);
    expect(reachedMilestone(79.9)).toBe(50);
    expect(reachedMilestone(80)).toBe(80);
    expect(reachedMilestone(100)).toBe(100);
    expect(reachedMilestone(250)).toBe(100);
  });
});

describe('actualFor', () => {
  const commission: any = { netSales: 1_000, creditNotesNet: 100, netCollected: 400 };

  it('SALES is net of credit notes, COLLECTION is net collected, NEW_CUSTOMERS is the count', () => {
    expect(actualFor(GoalMetric.SALES, commission, 7)).toBe(900);
    expect(actualFor(GoalMetric.COLLECTION, commission, 7)).toBe(400);
    expect(actualFor(GoalMetric.NEW_CUSTOMERS, commission, 7)).toBe(7);
  });

  it('is 0 for money metrics when the seller has no commission data', () => {
    expect(actualFor(GoalMetric.SALES, undefined, 7)).toBe(0);
  });
});

describe('periods', () => {
  it('validates YYYY-MM', () => {
    expect(assertPeriod('2026-11')).toBe('2026-11');
    for (const bad of ['2026-13', '2026-1', '26-11', '', undefined, 202611]) {
      expect(() => assertPeriod(bad)).toThrow(BadRequestException);
    }
  });

  it('currentPeriod uses Santiago time', () => {
    expect(currentPeriod(at('2026-11-19T12:00:00'))).toBe('2026-11');
  });

  it('periodRange covers the whole Santiago month', () => {
    const { start, end } = periodRange('2026-11');
    expect(DateTime.fromJSDate(start, { zone: 'America/Santiago' }).toISO()).toContain('2026-11-01T00:00:00');
    expect(DateTime.fromJSDate(end, { zone: 'America/Santiago' }).toISO()).toContain('2026-11-30T23:59:59');
  });
});

describe('goalMilestoneMessage', () => {
  const base = { userId: 'u', sellerId: 's', goalId: 'g', period: '2026-11', actual: 800_000, target: 1_000_000 };

  it('says the percentage reached for partial milestones', () => {
    const { title, message } = goalMilestoneMessage({ ...base, metric: 'SALES', milestone: 80 });
    expect(title).toBe('Vas al 80% de tu meta');
    expect(message).toContain('ventas');
    expect(message).toContain('noviembre');
  });

  it('celebrates at 100% and formats counts without currency', () => {
    expect(goalMilestoneMessage({ ...base, metric: 'SALES', milestone: 100 }).title).toBe('¡Meta cumplida!');
    const customers = goalMilestoneMessage({ ...base, metric: 'NEW_CUSTOMERS', milestone: 100, actual: 5, target: 5 });
    expect(customers.message).toBe('Cumpliste tu meta de clientes nuevos de noviembre: 5 de 5.');
  });
});
