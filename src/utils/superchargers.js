import { VERIFIED_SUPERCHARGERS } from '../data/verifiedSuperchargers.js';
import { formatMiles, hasCoords, milesBetween } from './geoDistance.js';
import { isValidLatLng, parseCoordinate } from './nearestCity.js';

const OPEN_STATUSES = new Set(['OPEN', 'EXPANDING']);

export function isOpenSupercharger(site) {
  return OPEN_STATUSES.has(String(site?.status || '').toUpperCase());
}

export function formatSuperchargerAddress(site) {
  const parts = [site?.street, site?.city, site?.state].filter(Boolean);
  if (site?.zip) parts.push(site.zip);
  return parts.join(', ') || null;
}

export function normalizeSupercharger(site) {
  const latitude = parseCoordinate(site?.latitude ?? site?.gps?.latitude);
  const longitude = parseCoordinate(site?.longitude ?? site?.gps?.longitude);
  if (!isValidLatLng(latitude, longitude)) return null;
  const name = String(site?.name || '').trim();
  if (!name) return null;
  const stallCount = Number(site?.stallCount);
  const powerKilowatt = Number(site?.powerKilowatt);
  const address = site?.address && typeof site.address === 'object' ? site.address : {};

  return {
    id: String(site.id || site.sourceId || `${name}:${latitude}:${longitude}`),
    name,
    status: String(site.status || 'OPEN').toUpperCase(),
    stallCount: Number.isFinite(stallCount) && stallCount > 0 ? stallCount : null,
    powerKilowatt: Number.isFinite(powerKilowatt) && powerKilowatt > 0 ? powerKilowatt : null,
    latitude,
    longitude,
    street: site.street || address.street || null,
    city: site.city || address.city || null,
    state: site.state || address.state || null,
    zip: site.zip || address.zip || null,
    source: site.source || 'supercharge.info',
  };
}

export function closestSuperchargers(origin, sites = VERIFIED_SUPERCHARGERS, { limit = 5, radiusMiles = 40 } = {}) {
  if (!hasCoords(origin)) return [];
  return (Array.isArray(sites) ? sites : [])
    .map(normalizeSupercharger)
    .filter((site) => site && isOpenSupercharger(site))
    .map((site) => {
      const miles = milesBetween(origin, site);
      return {
        ...site,
        miles,
        milesLabel: formatMiles(miles),
        address: formatSuperchargerAddress(site),
      };
    })
    .filter((site) => Number.isFinite(site.miles) && site.miles <= radiusMiles)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, Math.max(1, limit));
}

export function stallCountLabel(site) {
  if (!Number.isFinite(Number(site?.stallCount)) || Number(site.stallCount) <= 0) return null;
  const count = Math.round(Number(site.stallCount));
  return `${count} stall${count === 1 ? '' : 's'}`;
}

export function appleMapsDirectionsUrl(point) {
  if (!hasCoords(point)) return null;
  return `https://maps.apple.com/?daddr=${Number(point.latitude).toFixed(6)},${Number(point.longitude).toFixed(6)}`;
}

export function googleMapsDirectionsUrl(point) {
  if (!hasCoords(point)) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${Number(point.latitude).toFixed(6)},${Number(point.longitude).toFixed(6)}`;
}

export function directionsUrl(point, userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '') {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return appleMapsDirectionsUrl(point);
  return googleMapsDirectionsUrl(point);
}

export function verifiedFallbackSuperchargers() {
  return VERIFIED_SUPERCHARGERS.map(normalizeSupercharger).filter(Boolean);
}
