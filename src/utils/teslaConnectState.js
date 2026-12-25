import { getCommandFleetStatusStrip } from './vehicleDisplayUtils';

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

function countFromStrip(entry) {
  return Number(entry?.value) || 0;
}

export function getFleetMonumentHeroSubline({
  strip = null,
  fleetCity = 'Orlando',
  total = 0,
} = {}) {
  const city = fleetCity || 'Orlando';
  const online = countFromStrip(strip?.active);
  const charging = countFromStrip(strip?.charging);
  const asleep = countFromStrip(strip?.asleep);
  const parked = countFromStrip(strip?.parked);
  const down = countFromStrip(strip?.down);
  const fleetTotal = Number(strip?.total) || total || 0;

  if (down > 0 && online === 0 && charging === 0 && asleep === 0 && parked === 0) {
    return down === 1
      ? `1 needs attention · ${city}`
      : `${down} need attention · ${city}`;
  }
  if (online > 0) {
    return online === 1 && fleetTotal === 1
      ? `1 online · ${city}`
      : `${online} online · ${city}`;
  }
  if (charging > 0) {
    return charging === 1
      ? `1 charging · ${city}`
      : `${charging} charging · ${city}`;
  }
  if (asleep > 0) {
    return asleep === 1
      ? `1 asleep · ${city}`
      : `${asleep} asleep · ${city}`;
  }
  if (parked > 0) {
    return parked === 1
      ? `1 parked · ${city}`
      : `${parked} parked · ${city}`;
  }
  if (fleetTotal > 0) return `0 of ${fleetTotal} online · ${city}`;
  return `0 of 0 online · ${city}`;
}

export function getFleetMonumentStatusCopy({
  realFleet = [],
  realSyncStatus = null,
  isLoadingReal = false,
  teslaAccountConnected = null,
  fleetCity = 'Orlando',
  offline = 0,
  strip = null,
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

  const resolvedStrip = strip || getCommandFleetStatusStrip(realFleet, realFleet, 0, realSyncStatus?.state || 'success');
  const down = countFromStrip(resolvedStrip?.down);
  const asleep = countFromStrip(resolvedStrip?.asleep) + countFromStrip(resolvedStrip?.parked);
  let footerLine = 'Fleet healthy.';
  if (down > 0) footerLine = down === 1 ? 'A car needs attention.' : `${down} cars need attention.`;
  else if (asleep > 0 || offline > 0) footerLine = 'Car asleep — last known status is shown.';

  return {
    heroSubline: getFleetMonumentHeroSubline({
      strip: resolvedStrip,
      fleetCity,
      total: realFleet.length,
    }),
    footerLine,
    doItLabel: 'Sync Tesla',
    action: 'sync',
  };
}
