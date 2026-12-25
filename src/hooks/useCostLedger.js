import { useCallback, useEffect, useState } from 'react';
import {
  COST_LEDGER_EVENT,
  addCostExpense,
  deleteCostExpense,
  importCostExpenses,
  isCostLedgerConfigured,
  ledgerForScope,
  readCostLedgerState,
  restoreCostExpense,
  saveCostBaseline,
  saveCybercabBaselinePreset,
  saveSubscriptionPreset,
  setActiveLedgerScope,
} from '../services/costLedgerStore';

export default function useCostLedger() {
  const [state, setState] = useState(readCostLedgerState);

  useEffect(() => {
    const refresh = () => setState(readCostLedgerState());
    window.addEventListener(COST_LEDGER_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(COST_LEDGER_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const setScope = useCallback((scope) => {
    setState(setActiveLedgerScope(scope));
  }, []);

  const saveBaseline = useCallback((scope, baseline) => {
    setState(saveCostBaseline(scope, baseline));
  }, []);

  const applySubscription = useCallback((scope, amount) => {
    setState(saveSubscriptionPreset(scope, amount));
  }, []);

  const applyCybercabPreset = useCallback((scope) => {
    setState(saveCybercabBaselinePreset(scope));
  }, []);

  const addExpense = useCallback((scope, expense) => {
    setState(addCostExpense(scope, expense));
  }, []);

  const importExpenses = useCallback((scope, expenses) => {
    const result = importCostExpenses(scope, expenses);
    setState(result.state);
    return result.imported;
  }, []);

  const removeExpense = useCallback((scope, expenseId) => {
    const result = deleteCostExpense(scope, expenseId);
    setState(result.state);
    return result.removed;
  }, []);

  const undoExpense = useCallback((scope, expense) => {
    setState(restoreCostExpense(scope, expense));
  }, []);

  const scope = state.activeScope || 'fleet';
  const ledger = ledgerForScope(state, scope);

  return {
    state,
    scope,
    ledger,
    configured: isCostLedgerConfigured(state),
    setScope,
    saveBaseline,
    applySubscription,
    applyCybercabPreset,
    addExpense,
    importExpenses,
    removeExpense,
    undoExpense,
  };
}
