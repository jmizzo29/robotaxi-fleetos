import { describe, expect, it } from 'vitest';
import {
  CYBERCAB_BASELINE_PRESET,
  CYBERCAB_EXAMPLE_LOAN_MONTHLY,
  applyCybercabBaselinePreset,
  applySubscriptionPreset,
  buildBreakEvenSummary,
  exampleCybercabLoanMonthly,
  formatTodayBreakEvenLine,
  sanitizeCostBaseline,
  sanitizeExpense,
  vehicleLedgerScopes,
} from './costLedger';

describe('cost ledger calculations', () => {
  it('adds the monthly baseline to this month of logged expenses and divides by 30', () => {
    const summary = buildBreakEvenSummary({
      baseline: {
        loanLeaseMonthly: 580,
        insuranceMonthly: 210,
        subscriptionMonthly: 299,
        chargingMonthly: 168,
        maintenanceMonthly: 80,
      },
      expenses: [
        { id: 'a', amount: 42.5, category: 'Charging', date: '2026-12-04', createdAt: '2026-12-04T12:00:00.000Z' },
        { id: 'b', amount: 18, category: 'Cleaning', date: '2026-11-30', createdAt: '2026-11-30T12:00:00.000Z' },
      ],
      now: new Date('2026-12-24T15:00:00'),
    });

    expect(summary.fixedMonthly).toBe(1337);
    expect(summary.loggedMonthly).toBe(42.5);
    expect(summary.monthlyCost).toBe(1379.5);
    expect(summary.dailyBreakEven).toBe(45.98);
    expect(summary.annualizedCost).toBe(16554);
    expect(summary.dailyCopy).toMatch(/\$45\.98\/day net needed to break even/);
    expect(summary.honesty).toMatch(/imported Supercharger bills/i);
    expect(summary.costPerMile).toBeNull();
    expect(summary.monthExpenses).toHaveLength(1);
  });

  it('ignores invalid baseline numbers and clamps negatives to zero', () => {
    expect(sanitizeCostBaseline({
      loanLeaseMonthly: -20,
      insuranceMonthly: 'nope',
      subscriptionMonthly: 99.456,
    })).toMatchObject({
      loanLeaseMonthly: 0,
      insuranceMonthly: 0,
      subscriptionMonthly: 99.46,
      chargingMonthly: 0,
    });
  });

  it('applies FSD, Cybercab, and zero subscription presets without touching other fields', () => {
    const start = sanitizeCostBaseline({ loanLeaseMonthly: 400, insuranceMonthly: 180 });
    expect(applySubscriptionPreset(start, 99).subscriptionMonthly).toBe(99);
    expect(applySubscriptionPreset(start, 299).subscriptionMonthly).toBe(299);
    expect(applySubscriptionPreset(start, 0)).toMatchObject({
      loanLeaseMonthly: 400,
      insuranceMonthly: 180,
      subscriptionMonthly: 0,
    });
  });

  it('labels the Cybercab baseline as a financed $29,990 example with a $299 subscription', () => {
    expect(exampleCybercabLoanMonthly()).toBe(CYBERCAB_EXAMPLE_LOAN_MONTHLY);
    expect(CYBERCAB_EXAMPLE_LOAN_MONTHLY).toBeGreaterThan(500);
    expect(applyCybercabBaselinePreset()).toEqual(CYBERCAB_BASELINE_PRESET);
    expect(CYBERCAB_BASELINE_PRESET.subscriptionMonthly).toBe(299);
    expect(CYBERCAB_BASELINE_PRESET.loanLeaseMonthly).toBe(CYBERCAB_EXAMPLE_LOAN_MONTHLY);
  });

  it('rejects empty expenses and keeps a short optional note', () => {
    expect(sanitizeExpense({ amount: 0, category: 'Charging' })).toBeNull();
    expect(sanitizeExpense({
      amount: 12.345,
      category: 'Unknown',
      date: '2026-12-24',
      note: '  Supercharger stop  ',
    })).toMatchObject({
      amount: 12.35,
      category: 'Other',
      date: '2026-12-24',
      note: 'Supercharger stop',
    });
  });

  it('scopes one car directly and offers All cars when the fleet has more than one vehicle', () => {
    expect(vehicleLedgerScopes([])).toEqual([{ key: 'fleet', name: 'This car' }]);
    expect(vehicleLedgerScopes([{ vin: 'VIN1', name: 'Night Shift', isReal: true }])).toEqual([
      { key: 'VIN1', name: 'Night Shift' },
    ]);
    expect(vehicleLedgerScopes([
      { vin: 'VIN1', name: 'Night Shift', isReal: true },
      { vin: 'VIN2', name: 'Day Shift', isReal: true },
    ]).map((item) => item.key)).toEqual(['fleet', 'VIN1', 'VIN2']);
  });

  it('shows cost per mile only when monthly miles are greater than zero', () => {
    const quiet = buildBreakEvenSummary({
      baseline: { loanLeaseMonthly: 960, monthlyMiles: 0 },
    });
    expect(quiet.costPerMile).toBeNull();
    expect(quiet.costPerMileLabel).toBeNull();

    const entered = buildBreakEvenSummary({
      baseline: { loanLeaseMonthly: 960, monthlyMiles: 1000 },
    });
    expect(entered.monthlyCost).toBe(960);
    expect(entered.costPerMile).toBe(0.96);
    expect(entered.costPerMileLabel).toBe('$0.96/mi');

    const derived = buildBreakEvenSummary({
      baseline: { loanLeaseMonthly: 960, monthlyMiles: 0 },
      derivedMonthlyMiles: 1000,
    });
    expect(derived.costPerMileLabel).toBe('$0.96/mi');
    expect(derived.monthlyMilesSource).toBe('odometer');
  });

  it('keeps the Today line to one setup prompt or one monthly and daily summary', () => {
    const summary = buildBreakEvenSummary({
      baseline: { loanLeaseMonthly: 300, insuranceMonthly: 0, subscriptionMonthly: 0, chargingMonthly: 0, maintenanceMonthly: 0 },
    });
    expect(formatTodayBreakEvenLine(summary, false)).toBe('Set up monthly costs');
    expect(formatTodayBreakEvenLine(summary, true)).toBe('$300.00/mo · $10.00/day to break even');
  });
});
