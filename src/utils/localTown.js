import { KNOWN_TOWNS } from '../data/knownTowns.js';
import { haversineMiles, isValidLatLng, parseCoordinate } from './nearestCity.js';

const MAX_TOWN_MATCH_MILES = 45;

const STATE_ABBR = {
  florida: 'FL',
  texas: 'TX',
  arizona: 'AZ',
  california: 'CA',
  nevada: 'NV',
};

export function formatTownLabel(name, state) {
  const town = String(name || '').trim();
  if (!town) return null;
  const region = abbreviateState(state);
  return region ? `${town}, ${region}` : town;
}

export function abbreviateState(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (/^[A-Za-z]{2}$/.test(raw)) return raw.toUpperCase();
  return STATE_ABBR[raw.toLowerCase()] || raw;
}

export function nearestKnownTown(latitude, longitude, towns = KNOWN_TOWNS) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (!isValidLatLng(lat, lng) || !Array.isArray(towns) || towns.length === 0) return null;

  let best = null;
  for (const town of towns) {
    const townLat = parseCoordinate(town?.latitude);
    const townLng = parseCoordinate(town?.longitude);
    if (!town?.name || !isValidLatLng(townLat, townLng)) continue;
    const distanceMiles = haversineMiles(lat, lng, townLat, townLng);
    if (!best || distanceMiles < best.distanceMiles) {
      best = {
        name: town.name,
        state: town.state || null,
        label: formatTownLabel(town.name, town.state),
        latitude: townLat,
        longitude: townLng,
        distanceMiles,
        source: 'known-town',
      };
    }
  }
  return best;
}

export function townFromVehicleCity(vehicle) {
  const raw = String(vehicle?.city || '').trim();
  if (!raw) return null;
  const [name, state] = raw.split(',').map((part) => part.trim());
  return {
    name,
    state: state || null,
    label: formatTownLabel(name, state) || raw,
    source: 'vehicle',
  };
}

export function parseMapboxTown(payload) {
  const features = Array.isArray(payload?.features) ? payload.features : [];
  for (const feature of features) {
    const types = feature?.place_type || [];
    const context = Array.isArray(feature?.context) ? feature.context : [];
    const place = types.includes('place') || types.includes('locality')
      ? feature
      : context.find((item) => String(item?.id || '').startsWith('place.') || String(item?.id || '').startsWith('locality.'));
    const region = types.includes('region')
      ? feature
      : context.find((item) => String(item?.id || '').startsWith('region.'));
    const name = place?.text || (types.includes('place') || types.includes('locality') ? feature?.text : null);
    const state = region?.short_code?.split('-').pop() || region?.text || null;
    const label = formatTownLabel(name, state);
    if (label) {
      const center = Array.isArray(feature?.center) ? feature.center : Array.isArray(place?.center) ? place.center : null;
      return {
        name,
        state: abbreviateState(state),
        label,
        source: 'mapbox',
        longitude: parseCoordinate(center?.[0]),
        latitude: parseCoordinate(center?.[1]),
      };
    }
  }
  return null;
}

export function parseNominatimTown(payload) {
  const address = payload?.address || {};
  const name = address.town || address.city || address.village || address.hamlet || address.municipality || address.county;
  const state = address.state || address.region;
  const label = formatTownLabel(name, state);
  if (!label) return null;
  return {
    name,
    state: abbreviateState(state),
    label,
    source: 'nominatim',
    latitude: parseCoordinate(payload?.lat),
    longitude: parseCoordinate(payload?.lon),
  };
}

export function townMatchesOrigin(town, latitude, longitude, maxMiles = MAX_TOWN_MATCH_MILES) {
  if (!town?.label) return false;
  const originLat = parseCoordinate(latitude);
  const originLng = parseCoordinate(longitude);
  const townLat = parseCoordinate(town.latitude);
  const townLng = parseCoordinate(town.longitude);
  if (!isValidLatLng(originLat, originLng) || !isValidLatLng(townLat, townLng)) return true;
  return haversineMiles(originLat, originLng, townLat, townLng) <= maxMiles;
}

export function parseGeoRegion(region) {
  const raw = String(region || '').trim();
  if (!raw) return null;
  const [name, state] = raw.split(',').map((part) => part.trim());
  const label = formatTownLabel(name, state) || raw;
  return { name, state: abbreviateState(state), label, source: 'geo-region' };
}

export function resolveLocalTownSync({
  latitude,
  longitude,
  vehicle = null,
  geoRegion = null,
} = {}) {
  const fromVehicle = townFromVehicleCity(vehicle);
  const nearest = nearestKnownTown(latitude, longitude);
  const fromRegion = parseGeoRegion(geoRegion);

  if (nearest && nearest.distanceMiles <= 12) return nearest;
  if (fromVehicle && fromVehicle.label) return fromVehicle;
  if (fromRegion) return fromRegion;
  if (nearest) return nearest;
  return null;
}

export async function reverseGeocodeWithMapbox(latitude, longitude, token, fetchImpl = fetch) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (!token || !isValidLatLng(lat, lng)) return null;
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng.toFixed(6)},${lat.toFixed(6)}.json?types=place,locality,neighborhood,district&limit=5&access_token=${encodeURIComponent(token)}`;
  const response = await fetchImpl(url);
  if (!response.ok) return null;
  return parseMapboxTown(await response.json());
}

export async function reverseGeocodeFromApi(latitude, longitude, fetchImpl = fetch) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (!isValidLatLng(lat, lng)) return null;
  const response = await fetchImpl(`/api/geo?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`, { cache: 'no-store' });
  if (!response.ok) return null;
  const payload = await response.json();
  if (payload?.source === 'vercel-ip') return null;
  const town = payload?.town?.label ? payload.town : (payload?.region ? parseGeoRegion(payload.region) : null);
  if (!town?.label) return null;
  if (!townMatchesOrigin(town, lat, lng)) return null;
  return town;
}

export async function resolveLocalTown({
  latitude,
  longitude,
  vehicle = null,
  geoRegion = null,
  mapboxToken = null,
  fetchImpl = fetch,
} = {}) {
  const fallback = resolveLocalTownSync({ latitude, longitude, vehicle, geoRegion });

  try {
    const mapboxTown = await reverseGeocodeWithMapbox(latitude, longitude, mapboxToken, fetchImpl);
    if (mapboxTown?.label && townMatchesOrigin(mapboxTown, latitude, longitude)) return mapboxTown;
  } catch {
    // Keep going — town labels must never block the map.
  }

  try {
    const apiTown = await reverseGeocodeFromApi(latitude, longitude, fetchImpl);
    if (apiTown?.label && townMatchesOrigin(apiTown, latitude, longitude)) return apiTown;
  } catch {
    // Offline or local preview without /api.
  }

  return fallback;
}
