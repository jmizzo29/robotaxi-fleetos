import { useCallback, useEffect, useState } from 'react';
import { useFleetAuthStatus } from '../auth/FleetAuthContext';
import {
  OWNER_EXCEPTION_RULES_EVENT,
  dismissExceptionForToday,
  patchExceptionRules,
  readExceptionRulesState,
  recordVehicleCleaned,
} from '../services/ownerExceptionRulesStore';

function userScope(user) {
  return user?.id || user?.email || user?.primaryEmailAddress?.emailAddress || 'local';
}

export default function useOwnerExceptionRules() {
  const { user } = useFleetAuthStatus();
  const userId = userScope(user);
  const [state, setState] = useState(() => readExceptionRulesState(userId));

  useEffect(() => {
    const refresh = () => setState(readExceptionRulesState(userId));
    refresh();
    window.addEventListener(OWNER_EXCEPTION_RULES_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(OWNER_EXCEPTION_RULES_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [userId]);

  const updateRules = useCallback((rules) => {
    setState(patchExceptionRules(userId, { rules }));
  }, [userId]);

  const markCleaned = useCallback((vehicleKey, payload) => {
    setState(recordVehicleCleaned(userId, vehicleKey, payload));
  }, [userId]);

  const dismissToday = useCallback((alertId) => {
    setState(dismissExceptionForToday(userId, alertId));
  }, [userId]);

  return {
    userId,
    rules: state.rules,
    cleaning: state.cleaning,
    dismissed: state.dismissed,
    updateRules,
    markCleaned,
    dismissToday,
  };
}
