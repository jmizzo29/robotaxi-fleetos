import { nearestMarketCity } from '../utils/nearestCity';
import { applyDetectedHomeCity, OWNER_OPS_KEY, patchOwnerOps, readOwnerOps } from './ownerOpsStore';

let autoDetectPromise = null;

export async function fetchGeoHomeCity(fetchImpl = fetch) {
  const response = await fetchImpl('/api/geo', { cache: 'no-store' });
  if (!response.ok) return null;
  const payload = await response.json();
  if (!payload?.detected || !payload.cityId) return null;
  return payload;
}

export async function geolocationPermissionState() {
  if (typeof navigator === 'undefined' || typeof navigator.permissions?.query !== 'function') {
    return 'unsupported';
  }
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status?.state || 'unsupported';
  } catch {
    return 'unsupported';
  }
}

export function readGpsCoordinates({ timeout = 8000 } = {}) {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || typeof navigator.geolocation?.getCurrentPosition !== 'function') {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position?.coords?.latitude,
          longitude: position?.coords?.longitude,
        });
      },
      () => resolve(null),
      { enableHighAccuracy: false, timeout, maximumAge: 5 * 60 * 1000 },
    );
  });
}

export async function nearestCityFromGps({ requestIfNeeded = false } = {}) {
  if (!requestIfNeeded) {
    const permission = await geolocationPermissionState();
    if (permission !== 'granted') return null;
  }
  const coords = await readGpsCoordinates();
  if (!coords) return null;
  return nearestMarketCity(coords.latitude, coords.longitude);
}

function hasPersistedHomeCityChoice() {
  const current = readOwnerOps();
  if (current.homeCityManual) return true;
  try {
    if (typeof window === 'undefined' || !window.localStorage.getItem(OWNER_OPS_KEY)) {
      return false;
    }
  } catch {
    return false;
  }
  // A previously saved non-default city is treated as the owner's Home City.
  // Noisy 5G carrier IP must not overwrite Orlando with Miami.
  return Boolean(current.homeCity && current.homeCity !== 'austin');
}

export async function runHomeCityAutoDetect({ fetchImpl = fetch } = {}) {
  if (readOwnerOps().homeCityManual) return readOwnerOps();

  try {
    const gpsCity = await nearestCityFromGps({ requestIfNeeded: false });
    if (gpsCity?.id) applyDetectedHomeCity(gpsCity.id);
  } catch {
    // GPS refinement is optional.
  }

  if (readOwnerOps().homeCityManual || hasPersistedHomeCityChoice()) return readOwnerOps();

  try {
    const geo = await fetchGeoHomeCity(fetchImpl);
    if (geo?.cityId) applyDetectedHomeCity(geo.cityId);
  } catch {
    // Keep the city already on screen. Detection must never block render.
  }

  return readOwnerOps();
}

export function startHomeCityAutoDetect(options) {
  if (typeof window === 'undefined') return Promise.resolve(readOwnerOps());
  if (!autoDetectPromise) {
    autoDetectPromise = runHomeCityAutoDetect(options).finally(() => {
      autoDetectPromise = null;
    });
  }
  return autoDetectPromise;
}

export function resetHomeCityAutoDetectForTests() {
  autoDetectPromise = null;
}

export async function applyPhoneLocationHomeCity() {
  const gpsCity = await nearestCityFromGps({ requestIfNeeded: true });
  if (!gpsCity?.id) return null;
  const current = readOwnerOps();
  patchOwnerOps({
    homeCity: gpsCity.id,
    homeCityManual: current.homeCityManual,
  });
  return gpsCity;
}
