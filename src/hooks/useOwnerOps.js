import { useCallback, useEffect, useState } from 'react';
import { OWNER_OPS_EVENT, patchOwnerOps, readOwnerOps } from '../services/ownerOpsStore';

export default function useOwnerOps() {
  const [ops, setOps] = useState(readOwnerOps);

  useEffect(() => {
    const refresh = () => setOps(readOwnerOps());
    window.addEventListener(OWNER_OPS_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(OWNER_OPS_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const update = useCallback((partial) => {
    setOps(patchOwnerOps(partial));
  }, []);

  return { ops, update };
}
