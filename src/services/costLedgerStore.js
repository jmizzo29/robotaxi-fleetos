/**
 * Owner-entered monthly costs and one-off expenses.
 * Same pattern as other owner inputs (localStorage + a window event).
 * Tesla tokens and live billing never live here.
 */

import {
  EMPTY_COST_BASELINE,
  applyCybercabBaselinePreset,
  applySubscriptionPreset,
  sanitizeCostBaseline,
  sanitizeExpense,
  sanitizeExpenses,
} from '../utils/costLedger';

export const COST_LEDGER_KEY = 'ownerfleet_cost_ledger_v1';
export const COST_LEDGER_EVENT = 'ownerfleet-cost-ledger';

function emptyLedger() {
  return {
    configured: false,
    baseline: { ...EMPTY_COST_BASELINE },
    expenses: [],
  };
}

export function defaultCostLedgerState() {
  return {
    activeScope: 'fleet',
    ledgers: {
      fleet: emptyLedger(),
    },
  };
}

function sanitizeLedger(input = {}) {
  const baseline = sanitizeCostBaseline(input.baseline);
  const expenses = sanitizeExpenses(input.expenses);
  const configured = input.configured === true
    || Object.values(baseline).some((value) => value > 0)
    || expenses.length > 0;
  return { configured, baseline, expenses };
}

export function normalizeCostLedgerState(input) {
  const base = defaultCostLedgerState();
  if (!input || typeof input !== 'object') return base;
  const ledgers = { fleet: sanitizeLedger(input.ledgers?.fleet) };
  const rawLedgers = input.ledgers && typeof input.ledgers === 'object' ? input.ledgers : {};
  for (const [key, value] of Object.entries(rawLedgers)) {
    if (!key || key === 'fleet') continue;
    ledgers[String(key).slice(0, 64)] = sanitizeLedger(value);
  }
  const activeScope = ledgers[input.activeScope] ? String(input.activeScope) : 'fleet';
  return { activeScope, ledgers };
}

export function readCostLedgerState() {
  if (typeof window === 'undefined') return defaultCostLedgerState();
  try {
    return normalizeCostLedgerState(JSON.parse(window.localStorage.getItem(COST_LEDGER_KEY) || 'null'));
  } catch {
    return defaultCostLedgerState();
  }
}

function writeCostLedgerState(next) {
  const normalized = normalizeCostLedgerState(next);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(COST_LEDGER_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new Event(COST_LEDGER_EVENT));
  }
  return normalized;
}

export function ledgerForScope(state, scope = 'fleet') {
  const current = normalizeCostLedgerState(state);
  return current.ledgers[scope] || current.ledgers.fleet || emptyLedger();
}

export function setActiveLedgerScope(scope) {
  const current = readCostLedgerState();
  const key = String(scope || 'fleet');
  const ledgers = { ...current.ledgers };
  if (!ledgers[key]) ledgers[key] = emptyLedger();
  return writeCostLedgerState({ ...current, activeScope: key, ledgers });
}

function patchScope(scope, patch) {
  const current = readCostLedgerState();
  const key = String(scope || current.activeScope || 'fleet');
  const existing = current.ledgers[key] || emptyLedger();
  const nextLedger = sanitizeLedger({
    ...existing,
    ...patch,
    baseline: patch.baseline ? { ...existing.baseline, ...patch.baseline } : existing.baseline,
    expenses: patch.expenses !== undefined ? patch.expenses : existing.expenses,
  });
  return writeCostLedgerState({
    ...current,
    activeScope: key,
    ledgers: {
      ...current.ledgers,
      [key]: nextLedger,
    },
  });
}

export function saveCostBaseline(scope, baseline) {
  return patchScope(scope, {
    configured: true,
    baseline: sanitizeCostBaseline(baseline),
  });
}

export function saveSubscriptionPreset(scope, amount) {
  const current = ledgerForScope(readCostLedgerState(), scope);
  return saveCostBaseline(scope, applySubscriptionPreset(current.baseline, amount));
}

export function saveCybercabBaselinePreset(scope) {
  return patchScope(scope, {
    configured: true,
    baseline: applyCybercabBaselinePreset(),
  });
}

export function addCostExpense(scope, expense, options) {
  const clean = sanitizeExpense(expense, options);
  if (!clean) return readCostLedgerState();
  const current = ledgerForScope(readCostLedgerState(), scope);
  if (clean.externalId && current.expenses.some((entry) => (
    entry.externalId === clean.externalId || entry.id === clean.id
  ))) {
    return readCostLedgerState();
  }
  return patchScope(scope, {
    configured: true,
    expenses: [clean, ...current.expenses],
  });
}

export function importCostExpenses(scope, expenses = [], options) {
  const current = ledgerForScope(readCostLedgerState(), scope);
  const incoming = [];
  const seen = new Set(
    current.expenses.flatMap((entry) => [entry.externalId, entry.id].filter(Boolean).map(String)),
  );
  for (const expense of Array.isArray(expenses) ? expenses : []) {
    const clean = sanitizeExpense(expense, options);
    if (!clean) continue;
    if (clean.externalId && (seen.has(clean.externalId) || seen.has(clean.id))) continue;
    if (seen.has(clean.id)) continue;
    seen.add(clean.id);
    if (clean.externalId) seen.add(clean.externalId);
    incoming.push(clean);
  }
  if (!incoming.length) {
    return { state: readCostLedgerState(), imported: [] };
  }
  const state = patchScope(scope, {
    configured: true,
    expenses: [...incoming, ...current.expenses],
  });
  return { state, imported: incoming };
}

export function deleteCostExpense(scope, expenseId) {
  const current = ledgerForScope(readCostLedgerState(), scope);
  const removed = current.expenses.find((entry) => entry.id === expenseId) || null;
  const next = patchScope(scope, {
    expenses: current.expenses.filter((entry) => entry.id !== expenseId),
  });
  return { state: next, removed };
}

export function restoreCostExpense(scope, expense) {
  const clean = sanitizeExpense(expense);
  if (!clean) return readCostLedgerState();
  const current = ledgerForScope(readCostLedgerState(), scope);
  if (current.expenses.some((entry) => entry.id === clean.id)) return readCostLedgerState();
  return patchScope(scope, {
    configured: true,
    expenses: [clean, ...current.expenses],
  });
}

export function isCostLedgerConfigured(state = readCostLedgerState()) {
  const current = normalizeCostLedgerState(state);
  return Object.values(current.ledgers).some((ledger) => ledger.configured);
}
