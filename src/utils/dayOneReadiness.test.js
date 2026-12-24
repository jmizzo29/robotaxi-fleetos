import { describe, expect, it } from 'vitest';
import {
  DAY_ONE_ITEM_COUNT,
  buildReadinessScore,
  dayOneChecklistItems,
  isDayOneItemReady,
  resolveReadinessPlace,
  sanitizeDayOneNote,
} from './dayOneReadiness';

describe('Day 1 readiness score', () => {
  it('starts at 0 of 6 and reports a rounded percent', () => {
    expect(buildReadinessScore()).toEqual({
      readyCount: 0,
      total: DAY_ONE_ITEM_COUNT,
      percent: 0,
      label: '0 of 6 ready · 0%',
    });
  });

  it('counts manual checks and the auto cost-ledger item', () => {
    const score = buildReadinessScore({
      checked: { insurance: true, entity: true },
      costLedgerConfigured: false,
    });
    expect(score).toMatchObject({
      readyCount: 2,
      percent: 33,
      label: '2 of 6 ready · 33%',
    });
  });

  it('auto-checks the cost item only when the ledger is configured', () => {
    expect(isDayOneItemReady('costs', { costLedgerConfigured: false })).toBe(false);
    expect(isDayOneItemReady('costs', { checked: { costs: true }, costLedgerConfigured: false })).toBe(false);
    expect(isDayOneItemReady('costs', { costLedgerConfigured: true })).toBe(true);

    const score = buildReadinessScore({
      checked: { insurance: true, entity: true, localRules: true, charging: true, crew: true },
      costLedgerConfigured: true,
    });
    expect(score.label).toBe('6 of 6 ready · 100%');
  });
});

describe('Day 1 city and state guidance', () => {
  it('badges the owner Home City and state', () => {
    expect(resolveReadinessPlace('orlando')).toMatchObject({
      badge: 'Orlando, FL',
      state: 'FL',
    });
    expect(resolveReadinessPlace('austin').badge).toBe('Austin, TX');
    expect(resolveReadinessPlace('phoenix').badge).toBe('Phoenix, AZ');
  });

  it('falls back to a general US place when Home City is unset or all', () => {
    expect(resolveReadinessPlace('all').badge).toBe('United States');
    expect(resolveReadinessPlace('').cityId).toBe('us');
  });

  it('tailors insurance and local-rule copy for FL, TX, AZ, CA, and the US fallback', () => {
    const orlando = dayOneChecklistItems('orlando');
    expect(orlando).toHaveLength(6);
    expect(orlando.find((item) => item.id === 'insurance').guidance).toMatch(/627\.748/);
    expect(orlando.find((item) => item.id === 'localRules').guidance).toMatch(/MCO/);
    expect(orlando.find((item) => item.id === 'localRules').guidance).toMatch(/Verify before commercial launch/);

    expect(dayOneChecklistItems('tampa').find((item) => item.id === 'localRules').guidance).toMatch(/TPA/);
    expect(dayOneChecklistItems('miami').find((item) => item.id === 'localRules').guidance).toMatch(/MIA/);
    expect(dayOneChecklistItems('austin').find((item) => item.id === 'insurance').guidance).toMatch(/1954/);
    expect(dayOneChecklistItems('dallas').find((item) => item.id === 'localRules').guidance).toMatch(/DFW/);
    expect(dayOneChecklistItems('phoenix').find((item) => item.id === 'insurance').guidance).toMatch(/28-4038/);
    expect(dayOneChecklistItems('california').find((item) => item.id === 'localRules').guidance).toMatch(/CPUC/);
    expect(dayOneChecklistItems('all').find((item) => item.id === 'insurance').guidance).toMatch(/Most states require/);
  });

  it('keeps personal notes short and single-line', () => {
    expect(sanitizeDayOneNote('  Call   broker  ')).toBe('Call broker');
    expect(sanitizeDayOneNote('x'.repeat(200))).toHaveLength(120);
  });
});
