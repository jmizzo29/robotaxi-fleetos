/** Tesla Fleet API vehicle telemetry helpers, including Nov 2026 cached reads. */

import { extractVehicleHealth } from '../../src/utils/teslaVehicleHealth.js';
import { readLatLngPair } from '../../src/utils/nearestCity.js';

function pickVehicleGps(...pairs) {
  for (const pair of pairs) {
    const gps = readLatLngPair(pair?.latitude, pair?.longitude);
    if (gps) return gps;
  }
  return { latitude: null, longitude: null };
}

export const VEHICLE_DATA_ENDPOINTS = 'charge_state;drive_state;location_data;vehicle_state';

export function teslaVehicleTags(vehicle = {}) {
  return [...new Set(
    [vehicle.vin, vehicle.id_s, vehicle.id]
      .map((value) => String(value || '').trim())
      .filter(Boolean),
  )];
}

export function teslaTimestampToIso(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'string' && Number.isNaN(Number(value))) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  const ms = numeric < 1e12 ? numeric * 1000 : numeric;
  const date = new Date(ms);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function cachedTelemetryTimestamp(telemetry = {}) {
  return teslaTimestampToIso(telemetry?.charge_state?.timestamp)
    || teslaTimestampToIso(telemetry?.vehicle_state?.timestamp)
    || teslaTimestampToIso(telemetry?.climate_state?.timestamp)
    || teslaTimestampToIso(telemetry?.gui_settings?.timestamp)
    || null;
}

export function isCachedVehicleDataUnavailable(error) {
  const status = Number(error?.status);
  return status === 404 || status === 408 || status === 412 || status === 422 || status === 423;
}

export function sanitizeCachedVehicleData(telemetry = {}) {
  if (!telemetry || typeof telemetry !== 'object') return {};
  const next = { ...telemetry };
  delete next.drive_state;
  delete next.location_data;
  delete next.media_state;
  delete next.media_info;
  return next;
}

export function normalizeVehicle(vehicle, telemetry = {}, options = {}) {
  const source = options.source || 'none';
  const cached = source === 'cached';
  const safeTelemetry = cached ? sanitizeCachedVehicleData(telemetry) : (telemetry || {});
  const chargeState = safeTelemetry.charge_state || vehicle.charge_state || {};
  const driveState = cached ? {} : (safeTelemetry.drive_state || vehicle.drive_state || {});
  const vehicleState = safeTelemetry.vehicle_state || vehicle.vehicle_state || {};
  const locationData = cached ? {} : (safeTelemetry.location_data || vehicle.location_data || {});
  const cachedAt = cached ? cachedTelemetryTimestamp(safeTelemetry) : null;
  const health = extractVehicleHealth({
    ...vehicle,
    ...safeTelemetry,
    vehicle_state: vehicleState,
    odometer: vehicleState.odometer,
  }, options.previous);
  const gps = pickVehicleGps(driveState, locationData, options.previous);

  return {
    ...vehicle,
    ...safeTelemetry,
    id: vehicle.id_s || vehicle.id,
    vin: vehicle.vin,
    display_name: vehicle.display_name || vehicleState.vehicle_name || 'My Tesla',
    state: vehicle.state,
    status: driveState.shift_state ? 'DRIVING' : vehicle.state === 'online' ? 'PARKED' : vehicle.state?.toUpperCase(),
    battery: chargeState.battery_level ?? options.previous?.battery,
    latitude: gps.latitude,
    longitude: gps.longitude,
    chargingState: chargeState.charging_state ?? options.previous?.chargingState,
    batteryRange: chargeState.battery_range ?? options.previous?.batteryRange,
    chargeLimit: chargeState.charge_limit_soc ?? options.previous?.chargeLimit,
    softwareVersion: vehicleState.car_version ?? options.previous?.softwareVersion,
    locked: vehicleState.locked ?? options.previous?.locked,
    serviceMode: vehicleState.service_mode ?? options.previous?.serviceMode,
    odometer: health.odometer ?? options.previous?.odometer,
    tpms: health.tpms ?? options.previous?.tpms ?? null,
    softwareUpdate: health.softwareUpdate ?? options.previous?.softwareUpdate ?? null,
    speed: cached ? options.previous?.speed : driveState.speed,
    heading: cached
      ? options.previous?.heading
      : (driveState.heading ?? locationData.heading),
    gpsAsOf: cached
      ? options.previous?.gpsAsOf
      : (driveState.gps_as_of ?? locationData.gps_as_of),
    telemetrySource: source,
    telemetryCached: cached,
    cachedAt,
    syncedAt: new Date().toISOString(),
  };
}

export async function fetchTeslaVehiclePayload(request, tags, pathSuffix, options = {}) {
  let lastError = null;
  for (const tag of tags) {
    try {
      return await request(`/api/1/vehicles/${encodeURIComponent(tag)}${pathSuffix}`, options);
    } catch (error) {
      lastError = error;
      if (Number(error?.status) !== 404) throw error;
    }
  }
  if (lastError) throw lastError;
  const error = new Error('A Tesla vehicle identifier is required.');
  error.status = 400;
  throw error;
}

export async function enrichVehicleTelemetry({
  vehicle,
  request,
  baseURL,
  previous = null,
} = {}) {
  const tags = teslaVehicleTags(vehicle);
  const online = vehicle?.state === 'online';

  if (online) {
    try {
      const telemetryPayload = await fetchTeslaVehiclePayload(request, tags, '/vehicle_data', {
        baseURL,
        params: { endpoints: VEHICLE_DATA_ENDPOINTS },
      });
      return normalizeVehicle(vehicle, telemetryPayload.response || {}, { source: 'live', previous });
    } catch {
      // Fall through to cached last-known state without waking the car.
    }
  }

  try {
    const cachedPayload = await fetchTeslaVehiclePayload(request, tags, '/vehicle_data_cached', {
      baseURL,
    });
    return normalizeVehicle(vehicle, cachedPayload.response || {}, { source: 'cached', previous });
  } catch (error) {
    if (!isCachedVehicleDataUnavailable(error) && Number(error?.status) !== 401) {
      // Keep the vehicle list usable even when Tesla cache reads fail.
    }
    const fallback = normalizeVehicle(vehicle, {}, { source: previous ? 'cached' : 'none', previous });
    if (previous && fallback.battery == null && previous.battery != null) {
      fallback.battery = previous.battery;
    }
    return fallback;
  }
}
