import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  COST_LEDGER_KEY,
  addCostExpense,
  defaultCostLedgerState,
  deleteCostExpense,
  isCostLedgerConfigured,
  ledgerForScope,
  readCostLedgerState,
  restoreCostExpense,
  saveCostBaseline,
  saveCybercabBaselinePreset,
  saveSubscriptionPreset,
  setActiveLedgerScope,
} from './costLedgerStore';

describe('cost ledger persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('starts empty and unconfigured so signed-out preview still works', () => {
    expect(readCostLedgerState()).toEqual(defaultCostLedgerState());
    expect(isCostLedgerConfigured()).toBe(false);
  });

  it('saves a monthly baseline and reloads it from localStorage', () => {
    saveCostBaseline('fleet', {
      loanLeaseMonthly: 512,
      insuranceMonthly: 190,
      subscriptionMonthly: 99,
      chargingMonthly: 80,
      maintenanceMonthly: 40,
    });

    const stored = JSON.parse(window.localStorage.getItem(COST_LEDGER_KEY));
    expect(stored.ledgers.fleet.configured).toBe(true);
    expect(readCostLedgerState().ledgers.fleet.baseline).toMatchObject({
      loanLeaseMonthly: 512,
      insuranceMonthly: 190,
      subscriptionMonthly: 99,
    });
    expect(isCostLedgerConfigured()).toBe(true);
  });

  it('applies subscription and Cybercab presets into the active scope', () => {
    saveSubscriptionPreset('fleet', 99);
    expect(ledgerForScope(readCostLedgerState(), 'fleet').baseline.subscriptionMonthly).toBe(99);

    saveCybercabBaselinePreset('fleet');
    expect(ledgerForScope(readCostLedgerState(), 'fleet').baseline.subscriptionMonthly).toBe(299);
    expect(ledgerForScope(readCostLedgerState(), 'fleet').baseline.loanLeaseMonthly).toBeGreaterThan(0);
  });

  it('adds, deletes, and restores a logged expense', () => {
    addCostExpense('fleet', {
      id: 'exp-1',
      amount: 27.4,
      category: 'Charging',
      date: '2026-12-24',
      note: 'Home charging',
    });
    expect(ledgerForScope(readCostLedgerState(), 'fleet').expenses).toHaveLength(1);

    const { removed } = deleteCostExpense('fleet', 'exp-1');
    expect(removed).toMatchObject({ id: 'exp-1', amount: 27.4 });
    expect(ledgerForScope(readCostLedgerState(), 'fleet').expenses).toHaveLength(0);

    restoreCostExpense('fleet', removed);
    expect(ledgerForScope(readCostLedgerState(), 'fleet').expenses[0]).toMatchObject({
      id: 'exp-1',
      note: 'Home charging',
    });
  });

  it('keeps per-vehicle ledgers separate from the fleet-wide ledger', () => {
    saveCostBaseline('fleet', { loanLeaseMonthly: 100 });
    setActiveLedgerScope('VIN2');
    saveCostBaseline('VIN2', { loanLeaseMonthly: 640, subscriptionMonthly: 299 });

    const state = readCostLedgerState();
    expect(state.activeScope).toBe('VIN2');
    expect(ledgerForScope(state, 'fleet').baseline.loanLeaseMonthly).toBe(100);
    expect(ledgerForScope(state, 'VIN2').baseline.loanLeaseMonthly).toBe(640);
  });
});
