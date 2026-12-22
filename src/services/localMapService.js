import { VERIFIED_SUPERCHARGERS } from '../data/verifiedSuperchargers';
import { closestSuperchargers, verifiedFallbackSuperchargers } from '../utils/superchargers';
import { resolveLocalTown, resolveLocalTownSync } from '../utils/localTown';
import { isValidLatLng, parseCoordinate } from '../utils/nearestCity';

export async function fetchNearbySuperchargers({
  latitude,
  longitude,
  limit = 8,
  radiusMiles = 40,
  fetchImpl = fetch,
} = {}) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (!isValidLatLng(lat, lng)) {
    return { source: 'none', sites: [] };
  }

  try {
    const response = await fetchImpl(
      `/api/superchargers?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&limit=${limit}&radiusMiles=${radiusMiles}`,
      { cache: 'no-store' },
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
    // Use the verified snapshot when the live feed is unreachable.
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
