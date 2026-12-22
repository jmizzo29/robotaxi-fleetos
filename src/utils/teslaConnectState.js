export const TESLA_CONNECT_COPY = 'Connect your Tesla account to sync your fleet.';
export const TESLA_NOT_CONNECTED_CODE = 'TESLA_NOT_CONNECTED';
export const TESLA_NOT_CONNECTED_API_MESSAGE = 'Connect Tesla for this OwnerFleet user before syncing telemetry.';

export function isTeslaNotConnectedSync(realSyncStatus = null) {
  if (!realSyncStatus) return false;
  if (realSyncStatus.code === TESLA_NOT_CONNECTED_CODE) return true;

  const message = String(realSyncStatus.message || '');
  if (/connect tesla for this ownerfleet user before syncing telemetry/i.test(message)) return true;
  if (/connect your tesla account to sync your fleet/i.test(message)) return true;
  return realSyncStatus.httpStatus === 401 && /connect tesla/i.test(message);
}

export function needsTeslaConnect({
  realFleet = [],
  realSyncStatus = null,
  teslaAccountConnected = null,
} = {}) {
  if (Array.isArray(realFleet) && realFleet.length > 0) return false;
  if (realSyncStatus?.state === 'success') return false;
  if (teslaAccountConnected === true) return false;
  if (teslaAccountConnected === false) return true;
  return isTeslaNotConnectedSync(realSyncStatus);
}

export function getFleetMonumentStatusCopy({
  realFleet = [],
  realSyncStatus = null,
  isLoadingReal = false,
  teslaAccountConnected = null,
  fleetCity = 'Orlando',
  offline = 0,
} = {}) {
  const empty = !Array.isArray(realFleet) || realFleet.length === 0;
  const connectNeeded = needsTeslaConnect({ realFleet, realSyncStatus, teslaAccountConnected });

  if (connectNeeded) {
    return {
      heroSubline: isLoadingReal ? 'checking Tesla connection' : 'no vehicles yet',
      footerLine: TESLA_CONNECT_COPY,
      doItLabel: 'Connect Tesla',
      action: 'connect',
    };
  }

  if (empty && (isLoadingReal || realSyncStatus?.state === 'loading')) {
    return {
      heroSubline: 'syncing Tesla',
      footerLine: 'Syncing Tesla telemetry…',
      doItLabel: 'Sync Tesla',
      action: 'sync',
    };
  }

  if (empty && realSyncStatus?.state === 'error') {
    return {
      heroSubline: 'sync needed',
      footerLine: realSyncStatus.message || 'Tesla telemetry sync failed.',
      doItLabel: 'Sync Tesla',
      action: 'sync',
    };
  }

  if (empty) {
    return {
      heroSubline: 'no vehicles yet',
      footerLine: 'Sync Tesla to load your vehicle.',
      doItLabel: 'Sync Tesla',
      action: 'sync',
    };
  }

  return {
    heroSubline: `active now · ${fleetCity}`,
    footerLine: offline > 0 ? 'CAB offline — needs reconnect.' : 'Fleet healthy.',
    doItLabel: 'Sync Tesla',
    action: 'sync',
  };
}
