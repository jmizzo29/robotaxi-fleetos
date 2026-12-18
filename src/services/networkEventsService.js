import { fetchApiJson } from './apiClient';

export function emptyNetworkEventsState() {
  return {
    configured: false,
    provider: null,
    source: null,
    asOf: null,
    disclaimer: 'Public event listings for watch cities — not live robotaxi operations or owner demand scores.',
    setupNote: 'Add TICKETMASTER_API_KEY or PREDICTHQ_TOKEN on the server.',
    error: null,
    events: [],
    cities: [],
    cached: false,
  };
}

const NETWORK_TIMEOUT_MS = 12000;

export async function fetchNetworkEvents({ refresh = false, signal } = {}) {
  const path = refresh ? '/network/events?refresh=1' : '/network/events';
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error('Public events took too long to answer.');
      error.timedOut = true;
      reject(error);
    }, NETWORK_TIMEOUT_MS);
  });
  try {
    return await Promise.race([
      fetchApiJson(path, { signal }),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}
