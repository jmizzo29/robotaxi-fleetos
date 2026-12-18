import { describe, expect, it } from 'vitest';
import {
  buildFleetEconomics,
  dailyCostBreakdown,
  economicsToCsv,
  sanitizeOwnerCosts,
} from './ownerEconomics';

const asleep = {
  id: 'tesla-1',
  isReal: true,
  name: 'OCE',
  status: 'ASLEEP',
  revenue: 0,
};

describe('owner economics', () => {
  it('keeps cost edits inside safe bounds', () => {
    const costs = sanitizeOwnerCosts({ electricityRate: 0.18, insurance: -5, autonomySubscription: 120 });
    expect(costs.electricityRate).toBe(0.18);
    expect(costs.insurance).toBe(210);
    expect(costs.autonomySubscription).toBe(120);
  });

  it('labels an asleep car with no trips as modeled cost, not live profit', () => {
    const economics = buildFleetEconomics({
      realFleet: [asleep],
      totalEarnings: 0,
      syncState: 'success',
      trusted: false,
    });
    expect(economics.rows[0].grossLive).toBe(false);
    expect(economics.rows[0].source).toMatch(/asleep/i);
    expect(economics.rows[0].displayNet).toBeCloseTo(-economics.breakdown.dailyTotal, 5);
    expect(economics.sourceLabel).toMatch(/modeled/i);
    expect(economics.formula).toMatch(/subscription/i);
    expect(economics.formula).toMatch(/kWh/i);
  });

  it('subtracts modeled costs from live gross and says so', () => {
    const economics = buildFleetEconomics({
      realFleet: [{ ...asleep, status: 'PARKED', revenue: 120 }],
      totalEarnings: 120,
      syncState: 'success',
      trusted: true,
    });
    const row = economics.rows[0];
    expect(row.grossLive).toBe(true);
    expect(row.net).toBeCloseTo(120 - economics.breakdown.dailyTotal, 5);
    expect(row.source).toMatch(/live gross/i);
    expect(economics.sourceLabel).toMatch(/live gross, modeled costs/i);
  });

  it('exports a daily P&L that names the assumption', () => {
    const economics = buildFleetEconomics({
      realFleet: [asleep],
      syncState: 'success',
      trusted: false,
    });
    const csv = economicsToCsv(economics, { generatedAt: '2026-12-18T00:00:00.000Z' });
    expect(csv).toMatch(/Vehicle,Gross source/);
    expect(csv).toMatch(/OCE/);
    expect(csv).toMatch(/No live gross/);
    expect(csv).toMatch(/your assumption/i);
    expect(csv.split('\n')[1]).not.toMatch(/live tesla revenue/i);
  });

  it('daily lines add up to the daily total', () => {
    const breakdown = dailyCostBreakdown();
    const sum = breakdown.lines.reduce((total, line) => total + line.amount, 0);
    expect(sum).toBeCloseTo(breakdown.dailyTotal, 5);
    expect(breakdown.dailyTotal).toBeGreaterThan(0);
  });
});
