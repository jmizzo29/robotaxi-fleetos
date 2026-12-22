import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closestSuperchargers, normalizeSupercharger } from '../../src/utils/superchargers.js';
import { isValidLatLng, parseCoordinate } from '../../src/utils/nearestCity.js';

const SUPERCHARGE_INFO_URL = 'https://supercharge.info/service/supercharge/allSites';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const OPEN_STATUSES = new Set(['OPEN', 'EXPANDING']);

const FALLBACK_PATH = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../src/data/verifiedSuperchargers.json',
);

let cache = {
  expiresAt: 0,
  sites: null,
  source: null,
};

export function resetSuperchargerCache() {
  cache = { expiresAt: 0, sites: null, source: null };
}

export function loadVerifiedFallbackSites() {
  const raw = JSON.parse(readFileSync(FALLBACK_PATH, 'utf8'));
  return (Array.isArray(raw) ? raw : []).map(normalizeSupercharger).filter(Boolean);
}

export function normalizeLiveSite(site) {
  const status = String(site?.status || '').toUpperCase();
  if (!OPEN_STATUSES.has(status)) return null;
  return normalizeSupercharger({
    id: site?.id != null ? `sci-${site.id}` : site?.locationId,
    name: site?.name,
    status,
    stallCount: site?.stallCount,
    powerKilowatt: site?.powerKilowatt,
    latitude: site?.gps?.latitude,
    longitude: site?.gps?.longitude,
    street: site?.address?.street,
    city: site?.address?.city,
    state: site?.address?.state,
    zip: site?.address?.zip,
    source: 'supercharge.info',
  });
}

export async function loadOpenSuperchargers({ fetchImpl = fetch, force = false } = {}) {
  if (!force && cache.sites && cache.expiresAt > Date.now()) {
    return { sites: cache.sites, source: cache.source };
  }

  try {
    const response = await fetchImpl(SUPERCHARGE_INFO_URL, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'OwnerFleet/1.0 (https://ownerfleet.com; nearby Superchargers)',
      },
    });
    if (!response.ok) throw new Error(`supercharge.info ${response.status}`);
    const payload = await response.json();
    const sites = (Array.isArray(payload) ? payload : []).map(normalizeLiveSite).filter(Boolean);
    if (!sites.length) throw new Error('supercharge.info returned no open sites');
    cache = { sites, source: 'supercharge.info', expiresAt: Date.now() + CACHE_TTL_MS };
    return { sites, source: cache.source };
  } catch {
    const sites = loadVerifiedFallbackSites();
    cache = { sites, source: 'verified-fallback', expiresAt: Date.now() + 15 * 60 * 1000 };
    return { sites, source: cache.source };
  }
}

export async function nearbySuperchargers({
  latitude,
  longitude,
  limit = 8,
  radiusMiles = 40,
  fetchImpl = fetch,
} = {}) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (!isValidLatLng(lat, lng)) {
    return {
      origin: null,
      source: 'none',
      stallAvailability: 'unavailable',
      sites: [],
    };
  }

  const loaded = await loadOpenSuperchargers({ fetchImpl });
  const sites = closestSuperchargers(
    { latitude: lat, longitude: lng },
    loaded.sites,
    { limit, radiusMiles },
  );

  return {
    origin: { latitude: lat, longitude: lng },
    source: loaded.source,
    stallAvailability: 'unavailable',
    note: 'Stall counts are published site totals. Live stall availability is not in this public feed.',
    sites,
  };
}
