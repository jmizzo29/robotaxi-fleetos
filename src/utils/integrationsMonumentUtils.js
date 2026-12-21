export function getIntegrationsConvoy(realSyncStatus = null, aiAnalysis = null, options = {}) {
  const { signedIn = false, authPending = false } = options;
  const teslaLive = realSyncStatus?.state === 'success';
  const aiReady = Boolean(aiAnalysis?.provider);
  const mapboxLive = Boolean(import.meta.env.VITE_MAPBOX_TOKEN);
  const authLive = Boolean(signedIn);
  const memoryLive = false;
  const signalsLive = false;

  const liveFlags = [teslaLive, mapboxLive, aiReady, authLive];
  const connected = liveFlags.filter(Boolean).length;

  return {
    total: 6,
    connected,
    tesla: teslaLive ? 'On' : 'Off',
    mapbox: mapboxLive ? 'On' : 'Off',
    ai: aiReady ? 'On' : 'Waiting',
    memory: memoryLive ? 'On' : 'Planned',
    auth: authPending ? 'Checking' : authLive ? 'On' : 'Off',
    signals: signalsLive ? 'On' : 'Planned',
    teslaLive,
    mapboxLive,
    aiReady,
    authLive,
    memoryLive,
    signalsLive,
  };
}

export function getIntegrationsHero(convoy) {
  return {
    label: 'INTEGRATIONS',
    amount: `${convoy.connected}/${convoy.total}`,
    subline: 'live connections',
  };
}

export function getIntegrationsFooterLine(convoy) {
  if (convoy.teslaLive) return 'Tesla Fleet API syncing healthy.';
  if (convoy.mapboxLive) return 'Mapbox connected — live map ready.';
  return 'Connect Tesla to unlock fleet integrations.';
}

export function getIntegrationDetail(ckey, convoy) {
  const catalog = {
    tesla: {
      title: 'Tesla Fleet API',
      body: 'Live vehicle telemetry, charging state, GPS, odometer, and readiness.',
      status: convoy.teslaLive ? 'Live' : 'Not connected',
    },
    mapbox: {
      title: 'Mapbox',
      body: 'Operational map layer, markers, demand zones, and charging hubs.',
      status: convoy.mapboxLive ? 'Live' : 'Token required',
    },
    ai: {
      title: 'Fleet analysis',
      body: 'Local fleet rules, or a connected external model when one is configured.',
      status: convoy.aiReady ? 'Ready' : 'Pending',
    },
    memory: {
      title: 'Fleet Memory',
      body: 'Historical events, recommendations, and retrieval memory.',
      status: convoy.memoryLive ? 'Live' : 'Planned',
    },
    auth: {
      title: 'Sign-in',
      body: 'Secure sign-in, session, and fleet owner identity.',
      status: convoy.auth === 'Checking' ? 'Checking' : convoy.authLive ? 'On' : 'Off',
    },
    signals: {
      title: 'Social Signals',
      body: 'Tesla and market updates for expansion timing. Not connected.',
      status: convoy.signalsLive ? 'On' : 'Planned',
    },
  };
  return catalog[ckey] || catalog.tesla;
}
