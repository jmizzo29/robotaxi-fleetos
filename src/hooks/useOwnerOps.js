import { useCallback, useEffect, useState } from 'react';
import { OWNER_OPS_EVENT, patchOwnerOps, readOwnerOps, selectHomeCity } from '../services/ownerOpsStore';
import { startHomeCityAutoDetect } from '../services/homeCityDetect';

export default function useOwnerOps() {
  const [ops, setOps] = useState(readOwnerOps);

  useEffect(() => {
    const refresh = () => setOps(readOwnerOps());
    window.addEventListener(OWNER_OPS_EVENT, refresh);
    window.addEventListener('storage', refresh);
    startHomeCityAutoDetect();
    return () => {
      window.removeEventListener(OWNER_OPS_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const update = useCallback((partial) => {
    setOps(patchOwnerOps(partial));
  }, []);

  const chooseHomeCity = useCallback((homeCity) => {
    setOps(selectHomeCity(homeCity));
  }, []);

  return { ops, update, chooseHomeCity };
}
