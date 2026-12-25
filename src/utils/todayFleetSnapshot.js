import { isCachedTeslaTelemetry } from './teslaTelemetrySource';
import { nearestKnownTown } from './localTown';
import { readVehicleGps } from './vehicleGps';
import { readCachedVehicleLastKnown, readVehicleOdometer } from '../services/vehicleGpsCache';
import {
  getFleetPreviewMeta,
  lastSyncedLabel,
  vehicleBatteryPercent,
  vehicleDisplayName,
  vehicleStateLabel,
} from './vehicleDisplayUtils';

const PLUGGED_IN_STATES = new Set(['charging', 'starting', 'complete', 'stopped', 'nopower']);
const CHARGING_STATES = new Set(['charging', 'starting']);
const UNPLUGGED_STATES = new Set(['disconnected', 'unplugged']);

function finiteNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function vehicleVinKey(vehicle, index = 0) {
  return String(vehicle?.vin || vehicle?.id || `vehicle-${index}`);
}

export function vehicleChargingState(vehicle) {
  return String(
    vehicle?.chargingState
    || vehicle?.charging_state
    || vehicle?.charge_state?.charging_state
    || '',
  ).trim();
}

export function isVehicleCharging(vehicle) {
  return CHARGING_STATES.has(vehicleChargingState(vehicle).toLowerCase());
}

export function isVehiclePluggedIn(vehicle) {
  const state = vehicleChargingState(vehicle).toLowerCase();
  if (!state) return false;
  if (UNPLUGGED_STATES.has(state)) return false;
  return PLUGGED_IN_STATES.has(state);
}

export function isVehicleUnplugged(vehicle) {
  const state = vehicleChargingState(vehicle).toLowerCase();
  if (UNPLUGGED_STATES.has(state)) return true;
  if (!state) return false;
  return !isVehiclePluggedIn(vehicle);
}

export function chargingPlugLabel(vehicle) {
  const raw = vehicleChargingState(vehicle);
  const state = raw.toLowerCase();
  if (!state) return '—';
  if (CHARGING_STATES.has(state)) return 'Charging';
  if (UNPLUGGED_STATES.has(state)) return 'Unplugged';
  if (PLUGGED_IN_STATES.has(state)) return 'Plugged in';
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function vehiclePresenceLabel(vehicle) {
  const label = vehicleStateLabel(vehicle);
  if (label === 'Charging') return 'Online';
  if (label === 'Asleep' || label === 'Offline' || label === 'Parked' || label === 'Online') return label;
  const raw = String(vehicle?.state || vehicle?.status || '').toLowerCase();
  if (raw.includes('asleep') || raw.includes('sleep')) return 'Asleep';
  if (raw.includes('offline')) return 'Offline';
  if (raw.includes('park')) return 'Parked';
  if (raw.includes('online') || raw.includes('driv')) return 'Online';
  return label || '—';
}

export function isVehicleSleeping(vehicle) {
  const presence = vehiclePresenceLabel(vehicle);
  return presence === 'Asleep' || presence === 'Offline' || isCachedTeslaTelemetry(vehicle);
}

export function vehicleOdometerMiles(vehicle) {
  const live = readVehicleOdometer(vehicle);
  if (live != null) return live;
  return readCachedVehicleLastKnown(vehicle)?.odometer ?? null;
}

export function vehicleRangeMiles(vehicle) {
  return finiteNumber(
    vehicle?.batteryRange
    ?? vehicle?.battery_range
    ?? vehicle?.range
    ?? vehicle?.charge_state?.battery_range,
  );
}

export function vehicleSyncedAt(vehicle, realSyncStatus = null) {
  return vehicle?.syncedAt
    || vehicle?.lastSyncedAt
    || vehicle?.cachedAt
    || realSyncStatus?.lastSyncedAt
    || null;
}

export function vehicleLocationLabel(vehicle) {
  const city = vehicle?.city ? String(vehicle.city).trim() : '';
  if (city) return city;

  const cached = readCachedVehicleLastKnown(vehicle);
  const cachedTown = [cached?.town, cached?.state].filter(Boolean).join(', ');
  if (cachedTown) return cachedTown;

  const gps = readVehicleGps(vehicle);
  if (gps) {
    const town = nearestKnownTown(gps.latitude, gps.longitude);
    if (town?.label) return town.label;
    return `${gps.latitude.toFixed(3)}, ${gps.longitude.toFixed(3)}`;
  }

  if (isVehicleSleeping(vehicle)) return 'Waiting for GPS';
  return '—';
}

export function buildTodayVehicleSnapshot(vehicle, {
  preview = false,
  realSyncStatus = null,
  index = 0,
} = {}) {
  if (!vehicle) return null;

  const sleeping = isVehicleSleeping(vehicle);
  const cached = isCachedTeslaTelemetry(vehicle) || sleeping;
  const battery = vehicleBatteryPercent(vehicle);
  const odometer = vehicleOdometerMiles(vehicle);
  const range = vehicleRangeMiles(vehicle);
  const syncedAt = vehicleSyncedAt(vehicle, realSyncStatus);
  const meta = getFleetPreviewMeta(vehicle);
  const presence = vehiclePresenceLabel(vehicle);
  const plug = chargingPlugLabel(vehicle);

  return {
    key: vehicleVinKey(vehicle, index),
    vehicle,
    vin: vehicle.vin || null,
    name: vehicleDisplayName(vehicle),
    model: meta.subtitle || 'Tesla',
    preview: Boolean(preview || vehicle.preview),
    sleeping,
    cached,
    battery,
    batteryLabel: battery == null ? '—' : `${battery}%`,
    plugLabel: sleeping && plug === '—' ? '—' : plug,
    presenceLabel: sleeping && presence === 'Asleep' ? 'Asleep · cached' : presence,
    locationLabel: vehicleLocationLabel(vehicle),
    odometer,
    odometerLabel: odometer == null ? '—' : `${Math.round(odometer).toLocaleString()} mi`,
    range,
    rangeLabel: range == null ? '—' : `${Math.round(range)} mi`,
    syncedAt,
    lastSyncedLabel: lastSyncedLabel(syncedAt) || 'Last synced —',
    sourceLabel: preview || vehicle.preview
      ? 'Preview · sample car'
      : cached
        ? 'Asleep · cached'
        : 'Live Tesla',
    honestyNote: preview || vehicle.preview
      ? 'Sample vehicle for preview. This is not live Tesla telemetry.'
      : cached
        ? 'Last known Tesla state. The car was not woken.'
        : 'Live readings from the last Tesla sync.',
  };
}

export function buildTodayFleetSnapshots(realFleet = [], options = {}) {
  return (Array.isArray(realFleet) ? realFleet : [])
    .map((vehicle, index) => buildTodayVehicleSnapshot(vehicle, { ...options, index }))
    .filter(Boolean);
}

export function todaySnapshotMode({
  realFleet = [],
  preview = false,
  teslaConnectNeeded = false,
  teslaAccountConnected = null,
} = {}) {
  if (preview) return 'preview';
  if (Array.isArray(realFleet) && realFleet.length > 0) return 'connected';
  if (teslaConnectNeeded || teslaAccountConnected === false) return 'disconnected';
  if (teslaAccountConnected === true) return 'linked-empty';
  return 'disconnected';
}