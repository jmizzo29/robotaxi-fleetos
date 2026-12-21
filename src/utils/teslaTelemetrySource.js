export function isCachedTeslaTelemetry(vehicle) {
  return Boolean(vehicle?.telemetryCached || vehicle?.telemetrySource === 'cached');
}

export function teslaTelemetrySourceLabel(vehicle) {
  if (!vehicle?.isReal && vehicle?.isReal !== undefined) return 'Demo vehicle';
  if (isCachedTeslaTelemetry(vehicle)) return 'Last known · cached';
  if (vehicle?.telemetrySource === 'live' || String(vehicle?.state || '').toLowerCase() === 'online') {
    return 'Live Tesla';
  }
  return 'Tesla state';
}

export function teslaTelemetryFreshnessCopy(vehicle) {
  if (isCachedTeslaTelemetry(vehicle)) {
    return 'Last known Tesla state. The car was not woken.';
  }
  if (vehicle?.telemetrySource === 'live' || String(vehicle?.state || '').toLowerCase() === 'online') {
    return 'Live awake telemetry from Tesla.';
  }
  return 'Tesla vehicle state.';
}
