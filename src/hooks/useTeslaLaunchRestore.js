import { useEffect } from 'react';
import { getFleetOsSession } from '../services/sessionService';
import { shouldRestoreConnectedSessionToCommand } from '../utils/teslaLaunchRoutes';

export default function useTeslaLaunchRestore(route, navigate) {
  const shouldRestore = shouldRestoreConnectedSessionToCommand(route);

  useEffect(() => {
    if (!shouldRestore) return undefined;

    let cancelled = false;

    async function restoreTeslaSession() {
      try {
        const session = await getFleetOsSession();
        if (cancelled) return;
        if (session?.authenticated && session?.teslaConnected) {
          navigate('overview');
        }
      } catch {
        // If the session endpoint is unavailable or stalls, leave the connect route usable.
      }
    }

    restoreTeslaSession();

    return () => {
      cancelled = true;
    };
    // navigate sets window.location.hash; it is intentionally omitted to avoid
    // repeating the startup session probe on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldRestore, route]);
}
