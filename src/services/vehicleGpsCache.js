import { nearestKnownTown } from '../utils/localTown.js';
import { isValidLatLng, parseCoordinate } from '../utils/nearestCity.js';
import { readVehicleGps } from '../utils/vehicleGps.js';

export const VEHICLE_GPS_CACHE_KEY = 'ownerfleet_vehicle_gps_v1';

export function vehicleGpsCacheId(vehicle) {
  return String(vehicle?.vin || vehicle?.id || '').trim();
}

function validOdometer(value) {
  const miles = Number(value);
  if (!Number.isFinite(miles) || miles < 0) return null;
  return Math.round(miles);
}

export function readVehicleOdometer(vehicle) {
  return validOdometer(
    vehicle?.odometer
    ?? vehicle?.odometerMiles
    ?? vehicle?.vehicle_state?.odometer,
  );
}

function townParts(vehicle, latitude, longitude) {
  const rawCity = String(vehicle?.city || '').trim();
  if (rawCity) {
    const [town, state] = rawCity.split(',').map((part) => part.trim());
    return { town: town || rawCity, state: state || null };
  }
  const nearest = nearestKnownTown(latitude, longitude);
  if (!nearest) return { town: null, state: null };
  return { town: nearest.name || null, state: nearest.state || null };
}

function normalizeCacheEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const latitude = parseCoordinate(entry?.latitude);
  const longitude = parseCoordinate(entry?.longitude);
  const gpsOk = isValidLatLng(latitude, longitude);
  const odometer = validOdometer(entry?.odometer);
  const town = entry?.town ? String(entry.town).trim() : null;
  const state = entry?.state ? String(entry.state).trim() : null;
  if (!gpsOk && odometer == null && !town) return null;
  return {
    latitude: gpsOk ? latitude : null,
    longitude: gpsOk ? longitude : null,
    town,
    state,
    odometer,
    updatedAt: entry?.updatedAt || null,
  };
}

export function readVehicleGpsCache() {
  if (typeof window === 'undefined') return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(VEHICLE_GPS_CACHE_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed;
  } catch {
    return {};
  }
}

export function readCachedVehicleGps(vehicle) {
  const id = vehicleGpsCacheId(vehicle);
  if (!id) return null;
  const entry = normalizeCacheEntry(readVehicleGpsCache()[id]);
  if (!entry || !isValidLatLng(entry.latitude, entry.longitude)) return null;
  return entry;
}

export function readCachedVehicleLastKnown(vehicle) {
  const id = vehicleGpsCacheId(vehicle);
  if (!id) return null;
  return normalizeCacheEntry(readVehicleGpsCache()[id]);
}

export function persistVehicleGps(vehicle, extras = {}) {
  const id = vehicleGpsCacheId(vehicle);
  if (!id || typeof window === 'undefined') return null;

  const cache = readVehicleGpsCache();
  const previous = normalizeCacheEntry(cache[id]) || {};
  const gps = readVehicleGps(vehicle);
  const odometer = readVehicleOdometer(vehicle) ?? validOdometer(extras.odometer) ?? previous.odometer ?? null;

  if (!gps && odometer == null && previous.latitude == null && !previous.town) return null;

  const town = gps
    ? (extras.town || townParts(vehicle, gps.latitude, gps.longitude))
    : { town: extras.town?.town || previous.town || null, state: extras.town?.state || previous.state || null };

  const entry = {
    latitude: gps ? gps.latitude : (previous.latitude ?? null),
    longitude: gps ? gps.longitude : (previous.longitude ?? null),
    town: town.town || previous.town || null,
    state: town.state || previous.state || null,
    odometer,
    updatedAt: extras.updatedAt || new Date().toISOString(),
  };

  cache[id] = entry;
  window.localStorage.setItem(VEHICLE_GPS_CACHE_KEY, JSON.stringify(cache));
  return entry;
}

export function persistFleetGps(vehicles = []) {
  const list = Array.isArray(vehicles) ? vehicles : [];
  return list.map((vehicle) => persistVehicleGps(vehicle)).filter(Boolean);
}

export function hydrateVehicleWithCachedGps(vehicle) {
  if (!vehicle || typeof vehicle !== 'object') return vehicle;

  const live = readVehicleGps(vehicle);
  const cached = readCachedVehicleLastKnown(vehicle);
  const liveOdometer = readVehicleOdometer(vehicle);
  const odometer = liveOdometer ?? cached?.odometer ?? null;
  const withOdometer = odometer != null ? { ...vehicle, odometer } : { ...vehicle };

  if (live && vehicle.gpsLastKnown) {
    if (liveOdometer != null) persistVehicleGps({ ...withOdometer, latitude: live.latitude, longitude: live.longitude });
    return {
      ...withOdometer,
      latitude: live.latitude,
      longitude: live.longitude,
      gpsLastKnown: true,
    };
  }
  if (live) {
    persistVehicleGps({ ...withOdometer, latitude: live.latitude, longitude: live.longitude });
    return {
      ...withOdometer,
      latitude: live.latitude,
      longitude: live.longitude,
      gpsLastKnown: false,
    };
  }

  if (liveOdometer != null || cached?.odometer != null) {
    persistVehicleGps({ ...withOdometer, odometer });
  }

  if (!cached || !isValidLatLng(cached.latitude, cached.longitude)) {
    return {
      ...withOdometer,
      latitude: null,
      longitude: null,
    };
  }

  const city = vehicle.city
    || [cached.town, cached.state].filter(Boolean).join(', ')
    || vehicle.city;

  return {
    ...withOdometer,
    latitude: cached.latitude,
    longitude: cached.longitude,
    city: city || vehicle.city,
    gpsLastKnown: true,
    gpsCachedAt: cached.updatedAt,
  };
}

export function hydrateFleetWithCachedGps(vehicles = []) {
  return (Array.isArray(vehicles) ? vehicles : []).map(hydrateVehicleWithCachedGps);
}
