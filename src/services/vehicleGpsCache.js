import { nearestKnownTown } from '../utils/localTown.js';
import { isValidLatLng, parseCoordinate } from '../utils/nearestCity.js';
import { readVehicleGps } from '../utils/vehicleGps.js';

export const VEHICLE_GPS_CACHE_KEY = 'ownerfleet_vehicle_gps_v1';

export function vehicleGpsCacheId(vehicle) {
  return String(vehicle?.vin || vehicle?.id || '').trim();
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
  const latitude = parseCoordinate(entry?.latitude);
  const longitude = parseCoordinate(entry?.longitude);
  if (!isValidLatLng(latitude, longitude) || (latitude === 0 && longitude === 0)) return null;
  return {
    latitude,
    longitude,
    town: entry?.town ? String(entry.town).trim() : null,
    state: entry?.state ? String(entry.state).trim() : null,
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
  return normalizeCacheEntry(readVehicleGpsCache()[id]);
}

export function persistVehicleGps(vehicle, extras = {}) {
  const id = vehicleGpsCacheId(vehicle);
  const gps = readVehicleGps(vehicle);
  if (!id || !gps || typeof window === 'undefined') return null;

  const town = extras.town || townParts(vehicle, gps.latitude, gps.longitude);
  const entry = {
    latitude: gps.latitude,
    longitude: gps.longitude,
    town: town.town || null,
    state: town.state || null,
    updatedAt: extras.updatedAt || new Date().toISOString(),
  };

  const cache = readVehicleGpsCache();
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
  if (live && vehicle.gpsLastKnown) {
    return {
      ...vehicle,
      latitude: live.latitude,
      longitude: live.longitude,
      gpsLastKnown: true,
    };
  }
  if (live) {
    persistVehicleGps(vehicle);
    return {
      ...vehicle,
      latitude: live.latitude,
      longitude: live.longitude,
      gpsLastKnown: false,
    };
  }

  const cached = readCachedVehicleGps(vehicle);
  if (!cached) return vehicle;

  const city = vehicle.city
    || [cached.town, cached.state].filter(Boolean).join(', ')
    || vehicle.city;

  return {
    ...vehicle,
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
