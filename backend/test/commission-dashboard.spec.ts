import { describe, it, expect } from '@jest/globals';
import { worstHealth, growthPercent, isMidMonthAlert, commissionRate } from '../src/modules/seller/application/commission-dashboard';
import { goalAlertMessage } from '../src/modules/notification/application/listeners/goal-alert.listener';

describe('worstHealth', () => {
  it('is NO_GOALS without goals', () => {
    expect(worstHealth([])).toBe('NO_GOALS');
  });

  it('takes the worst goal status', () => {
    expect(worstHealth([{ status: 'ACHIEVED' }, { status: 'BEHIND' }, { status: 'ON_TRACK' }])).toBe('BEHIND');
    expect(worstHealth([{ status: 'ACHIEVED' }, { status: 'AT_RISK' }])).toBe('AT_RISK');
    expect(worstHealth([{ status: 'ACHIEVED' }, { status: 'ON_TRACK' }])).toBe('ON_TRACK');
    expect(worstHealth([{ status: 'ACHIEVED' }])).toBe('ACHIEVED');
  });

  it('treats a missed goal as worse than one at risk', () => {
    expect(worstHealth([{ status: 'AT_RISK' }, { status: 'MISSED' }])).toBe('MISSED');
  });
});

describe('growthPercent', () => {
  it('computes the change with one decimal', () => {
    expect(growthPercent(150, 100)).toBe(50);
    expect(growthPercent(90, 120)).toBe(-25);
    expect(growthPercent(101, 300)).toBe(-66.3);
  });

  it('is null when the previous period had no movement', () => {
    expect(growthPercent(100, 0)).toBeNull();
  });
});

describe('isMidMonthAlert', () => {
  const goal = { status: 'BEHIND' as const, percent: 30, daysElapsed: 16, daysInMonth: 30 };

  it('alerts past mid-month with under 50% of an open goal', () => {
    expect(isMidMonthAlert(goal)).toBe(true);
    expect(isMidMonthAlert({ ...goal, daysElapsed: 15 })).toBe(true); // 15 de 30: ya es la mitad
  });

  it('does not alert before mid-month', () => {
    expect(isMidMonthAlert({ ...goal, daysElapsed: 14 })).toBe(false);
  });

  it('does not alert at 50% or more', () => {
    expect(isMidMonthAlert({ ...goal, percent: 50 })).toBe(false);
    expect(isMidMonthAlert({ ...goal, percent: 49.9 })).toBe(true);
  });

  it('does not alert closed, unstarted or achieved goals', () => {
    expect(isMidMonthAlert({ ...goal, status: 'MISSED' })).toBe(false);
    expect(isMidMonthAlert({ ...goal, status: 'NOT_STARTED' })).toBe(false);
    expect(isMidMonthAlert({ ...goal, status: 'ACHIEVED' })).toBe(false);
  });
});

describe('commissionRate', () => {
  it('is the commission as a percentage of net sales', () => {
    expect(commissionRate(250, 10_000)).toBe(2.5);
  });

  it('is null without sales', () => {
    expect(commissionRate(100, 0)).toBeNull();
  });
});

describe('goalAlertMessage', () => {
  it('names the seller, the percentage, the metric and the month', () => {
    const { title, message } = goalAlertMessage({
      goalId: 'g', sellerId: 's', sellerName: 'Carlos Contreras', period: '2026-11', metric: 'SALES', percent: 32.5, actual: 325, target: 1000,
    });
    expect(title).toBe('Vendedor por debajo de su meta');
    expect(message).toBe('Carlos Contreras va al 32.5% de su meta de ventas netas de noviembre, pasada la mitad del mes.');
  });
});
