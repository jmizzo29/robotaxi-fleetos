import { cityById } from '../data/robotaxiMarkets';
import { VERIFIED_SUPERCHARGERS } from '../data/verifiedSuperchargers';
import { closestSuperchargers, verifiedFallbackSuperchargers } from '../utils/superchargers';
import { parseGeoRegion, resolveLocalTown, resolveLocalTownSync } from '../utils/localTown';
import { isValidLatLng, parseCoordinate } from '../utils/nearestCity';

export const LOCAL_MAP_FETCH_TIMEOUT_MS = 8000;

export async function fetchWithTimeout(url, options = {}, {
  timeoutMs = LOCAL_MAP_FETCH_TIMEOUT_MS,
  fetchImpl = fetch,
} = {}) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => controller?.abort(), timeoutMs);
  try {
    return await fetchImpl(url, {
      ...options,
      ...(controller ? { signal: controller.signal } : {}),
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchNearbySuperchargers({
  latitude,
  longitude,
  limit = 8,
  radiusMiles = 40,
  fetchImpl = fetch,
  timeoutMs = LOCAL_MAP_FETCH_TIMEOUT_MS,
} = {}) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (!isValidLatLng(lat, lng)) {
    return { source: 'none', sites: [] };
  }

  try {
    const response = await fetchWithTimeout(
      `/api/superchargers?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&limit=${limit}&radiusMiles=${radiusMiles}`,
      { cache: 'no-store' },
      { timeoutMs, fetchImpl },
    );
    if (response.ok) {
      const payload = await response.json();
      if (Array.isArray(payload?.sites) && payload.sites.length) {
        return {
          source: payload.source || 'api',
          sites: payload.sites,
          stallAvailability: payload.stallAvailability || 'unavailable',
        };
      }
    }
  } catch {
    // Use the verified snapshot when the live feed is unreachable or times out.
  }

  return {
    source: 'verified-fallback',
    stallAvailability: 'unavailable',
    sites: closestSuperchargers(
      { latitude: lat, longitude: lng },
      verifiedFallbackSuperchargers(VERIFIED_SUPERCHARGERS),
      { limit, radiusMiles },
    ),
  };
}

export async function fetchLocalTown({
  latitude,
  longitude,
  vehicle = null,
  geoRegion = null,
  mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN,
  fetchImpl = fetch,
} = {}) {
  const immediate = resolveLocalTownSync({ latitude, longitude, vehicle, geoRegion });
  const resolved = await resolveLocalTown({
    latitude,
    longitude,
    vehicle,
    geoRegion,
    mapboxToken,
    fetchImpl,
  });
  return resolved || immediate;
}

export async function fetchIpGeoOrigin({
  fetchImpl = fetch,
  timeoutMs = LOCAL_MAP_FETCH_TIMEOUT_MS,
} = {}) {
  try {
    const response = await fetchWithTimeout('/api/geo', { cache: 'no-store' }, { timeoutMs, fetchImpl });
    if (!response.ok) return null;
    const payload = await response.json();
    let latitude = parseCoordinate(payload?.latitude);
    let longitude = parseCoordinate(payload?.longitude);
    const cityId = payload?.cityId || null;
    if (!isValidLatLng(latitude, longitude) && cityId) {
      const city = cityById(cityId);
      latitude = city?.latitude ?? null;
      longitude = city?.longitude ?? null;
    }
    const town = payload?.town?.label
      ? payload.town
      : parseGeoRegion(payload?.region);
    return {
      latitude: isValidLatLng(latitude, longitude) ? latitude : null,
      longitude: isValidLatLng(latitude, longitude) ? longitude : null,
      cityId,
      cityName: payload?.cityName || null,
      town: town || null,
      source: payload?.source || 'vercel-ip',
    };
  } catch {
    return null;
  }
}
