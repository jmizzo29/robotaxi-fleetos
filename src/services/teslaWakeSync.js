import { getTeslaVehicles, wakeTeslaVehicle } from './teslaService';

export const WAKE_POLL_INTERVAL_MS = 3000;
export const WAKE_POLL_TIMEOUT_MS = 30000;
export const WAKE_REISSUE_AFTER_MS = 9000;
export const WAKE_PROGRESS_WAKING = 'Waking Tesla…';
export const WAKE_PROGRESS_SYNCING = 'Syncing telemetry…';
export const WAKE_TIMEOUT_MESSAGE = 'Tesla did not come online in time. Keep the car in coverage, wait a few seconds, then tap Wake & sync again.';
export const TODAY_WAKE_TIMEOUT_MESSAGE = 'Tesla did not come online in time. Keep the car in coverage, wait a few seconds, then tap Sync now again.';
export const WAKE_SUCCESS_MESSAGE = 'Tesla is online — telemetry synced.';
export const TODAY_SYNC_SUCCESS_MESSAGE = 'Synced just now';

export function vehicleNeedsWake(vehicle = {}) {
  if (!vehicle) return false;
  if (vehicle.telemetryCached || vehicle.telemetrySource === 'cached') return true;
  const state = String(vehicle.state || '').trim().toLowerCase();
  const status = String(vehicle.status || '').trim().toLowerCase();
  if (state === 'asleep' || state === 'offline' || status.includes('asleep') || status.includes('offline')) {
    return true;
  }
  return !isVehicleOnline(vehicle);
}

export function vehicleIdentity(vehicle = {}) {
  return [vehicle.vin, vehicle.id, vehicle.id_s]
    .map((value) => String(value || '').trim().replace(/^tesla-/i, ''))
    .filter(Boolean);
}

export function findSyncedVehicle(vehicles, target) {
  if (!Array.isArray(vehicles) || !target) return null;
  const wanted = new Set(vehicleIdentity(target));
  if (wanted.size === 0) return vehicles[0] || null;
  return vehicles.find((vehicle) => vehicleIdentity(vehicle).some((id) => wanted.has(id))) || null;
}

export function isVehicleOnline(vehicle = {}) {
  if (!vehicle) return false;
  const state = String(vehicle.state || '').trim().toLowerCase();
  if (state === 'online') return true;
  const status = String(vehicle.status || '').trim().toUpperCase();
  return ['PARKED', 'DRIVING', 'CHARGING', 'ONLINE'].includes(status)
    && state !== 'asleep'
    && state !== 'offline';
}

export function hasFreshLiveTelemetry(vehicle = {}) {
  if (!vehicle || !isVehicleOnline(vehicle)) return false;
  if (vehicle.telemetryCached || vehicle.telemetrySource === 'cached') return false;
  if (vehicle.telemetrySource && vehicle.telemetrySource !== 'live') return false;
  return true;
}

export function isTransitionalWakeFailure(error) {
  if (!error) return false;
  const status = Number(error.status);
  if (status === 408 || status === 504) return true;
  const text = `${error.code || ''} ${error.message || ''}`.toLowerCase();
  return text.includes('timeout')
    || text.includes('asleep')
    || text.includes('offline')
    || text.includes('waking');
}

function defaultSleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function wakeAndSyncTeslaVehicle(vehicle, options = {}) {
  const {
    wake = wakeTeslaVehicle,
    fetchVehicles = getTeslaVehicles,
    sleep = defaultSleep,
    now = () => Date.now(),
    onProgress = () => {},
    intervalMs = WAKE_POLL_INTERVAL_MS,
    timeoutMs = WAKE_POLL_TIMEOUT_MS,
    reissueAfterMs = WAKE_REISSUE_AFTER_MS,
  } = options;

  if (!vehicle?.vin && !vehicle?.id) {
    throw new Error('No Tesla vehicle ID is available to wake.');
  }

  onProgress(WAKE_PROGRESS_WAKING);

  let wakeIssuedAt = now();
  let wakeCount = 0;
  let lastWakeError = null;

  const issueWake = async () => {
    wakeCount += 1;
    wakeIssuedAt = now();
    try {
      const result = await wake(vehicle);
      lastWakeError = null;
      return result;
    } catch (error) {
      lastWakeError = error;
      if (!isTransitionalWakeFailure(error)) throw error;
      return { state: 'offline', waking: true, retryable: true };
    }
  };

  await issueWake();
  onProgress(WAKE_PROGRESS_SYNCING);

  const deadline = now() + timeoutMs;
  let lastVehicle = null;
  let lastVehicles = null;
  let lastPollError = null;

  while (now() <= deadline) {
    try {
      lastVehicles = await fetchVehicles({ force: true });
      lastPollError = null;
      if (!Array.isArray(lastVehicles)) {
        const unavailable = new Error('Tesla telemetry is still unavailable while the car wakes.');
        unavailable.status = 408;
        throw unavailable;
      }
      lastVehicle = findSyncedVehicle(lastVehicles, vehicle);
      if (hasFreshLiveTelemetry(lastVehicle)) {
        return {
          ok: true,
          vehicle: lastVehicle,
          vehicles: lastVehicles,
          attempts: wakeCount,
        };
      }
    } catch (error) {
      lastPollError = error;
      if (!isTransitionalWakeFailure(error) && Number(error?.status) !== 408) {
        throw error;
      }
    }

    const stillSleeping = !isVehicleOnline(lastVehicle);
    const shouldReissueWake = stillSleeping
      && wakeCount < 2
      && (now() - wakeIssuedAt) >= reissueAfterMs;

    if (shouldReissueWake) {
      onProgress(WAKE_PROGRESS_WAKING);
      await issueWake();
      onProgress(WAKE_PROGRESS_SYNCING);
    }

    if (now() + intervalMs > deadline) break;
    await sleep(intervalMs);
  }

  const timeoutError = new Error(WAKE_TIMEOUT_MESSAGE);
  timeoutError.code = 'TESLA_WAKE_TIMEOUT';
  timeoutError.vehicle = lastVehicle;
  timeoutError.vehicles = lastVehicles;
  timeoutError.cause = lastPollError || lastWakeError;
  throw timeoutError;
}
