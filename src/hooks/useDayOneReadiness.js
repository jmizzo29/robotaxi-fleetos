import { useCallback, useEffect, useState } from 'react';
import {
  DAY_ONE_READINESS_EVENT,
  readDayOneReadinessState,
  setDayOneItemChecked,
  setDayOneItemNote,
  toggleDayOneItemChecked,
} from '../services/dayOneReadinessStore';
import { COST_LEDGER_EVENT, isCostLedgerConfigured } from '../services/costLedgerStore';

export default function useDayOneReadiness() {
  const [state, setState] = useState(readDayOneReadinessState);
  const [costLedgerConfigured, setCostLedgerConfigured] = useState(isCostLedgerConfigured);

  useEffect(() => {
    const refreshChecklist = () => setState(readDayOneReadinessState());
    const refreshCosts = () => setCostLedgerConfigured(isCostLedgerConfigured());
    window.addEventListener(DAY_ONE_READINESS_EVENT, refreshChecklist);
    window.addEventListener(COST_LEDGER_EVENT, refreshCosts);
    window.addEventListener('storage', refreshChecklist);
    window.addEventListener('storage', refreshCosts);
    return () => {
      window.removeEventListener(DAY_ONE_READINESS_EVENT, refreshChecklist);
      window.removeEventListener(COST_LEDGER_EVENT, refreshCosts);
      window.removeEventListener('storage', refreshChecklist);
      window.removeEventListener('storage', refreshCosts);
    };
  }, []);

  const toggleItem = useCallback((itemId) => {
    setState(toggleDayOneItemChecked(itemId));
  }, []);

  const setChecked = useCallback((itemId, checked) => {
    setState(setDayOneItemChecked(itemId, checked));
  }, []);

  const saveNote = useCallback((itemId, note) => {
    setState(setDayOneItemNote(itemId, note));
  }, []);

  return {
    state,
    checked: state.checked,
    notes: state.notes,
    costLedgerConfigured,
    toggleItem,
    setChecked,
    saveNote,
  };
}
