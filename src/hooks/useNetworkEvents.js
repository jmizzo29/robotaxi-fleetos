import { useCallback, useEffect, useState } from 'react';
import { emptyNetworkEventsState, fetchNetworkEvents } from '../services/networkEventsService';

export default function useNetworkEvents() {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({
    ...emptyNetworkEventsState(),
    loading: true,
    timedOut: false,
  });

  const reload = useCallback(() => {
    setState((current) => ({
      ...current,
      loading: true,
      error: null,
      timedOut: false,
    }));
    setReloadKey((value) => value + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);

    fetchNetworkEvents({ refresh: reloadKey > 0, signal: controller.signal })
      .then((payload) => {
        if (cancelled) return;
        setState({
          ...emptyNetworkEventsState(),
          ...payload,
          loading: false,
          timedOut: false,
        });
      })
      .catch((error) => {
        if (cancelled) return;
        const timedOut = Boolean(error?.timedOut) || error?.name === 'AbortError';
        setState({
          ...emptyNetworkEventsState(),
          loading: false,
          timedOut,
          error: timedOut
            ? 'Public events took too long to answer.'
            : (error.message || 'Unable to load public events.'),
        });
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [reloadKey]);

  return { ...state, reload };
}
