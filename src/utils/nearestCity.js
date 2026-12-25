/**
 * Nearest OwnerFleet Home City matching.
 * Uses the same markets and coordinates as the Home City picker.
 */
import { MARKET_CITIES } from '../data/robotaxiMarkets.js';

const EARTH_RADIUS_MILES = 3958.8;

export function parseCoordinate(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(String(value).trim());
  return Number.isFinite(parsed) ? parsed : null;
}

export function isNullIsland(latitude, longitude) {
  return Number.isFinite(latitude)
    && Number.isFinite(longitude)
    && Math.abs(latitude) < 0.001
    && Math.abs(longitude) < 0.001;
}

export function isValidLatLng(latitude, longitude) {
  return Number.isFinite(latitude)
    && Number.isFinite(longitude)
    && latitude >= -90
    && latitude <= 90
    && longitude >= -180
    && longitude <= 180
    && !isNullIsland(latitude, longitude);
}

export function readLatLngPair(latitude, longitude) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  return isValidLatLng(lat, lng) ? { latitude: lat, longitude: lng } : null;
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

export function haversineMiles(lat1, lon1, lat2, lon2) {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function nearestMarketCity(latitude, longitude, cities = MARKET_CITIES) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (!isValidLatLng(lat, lng) || !Array.isArray(cities) || cities.length === 0) return null;

  let best = null;
  for (const city of cities) {
    const cityLat = parseCoordinate(city?.latitude);
    const cityLng = parseCoordinate(city?.longitude);
    if (!city?.id || !isValidLatLng(cityLat, cityLng)) continue;
    const distanceMiles = haversineMiles(lat, lng, cityLat, cityLng);
    if (!best || distanceMiles < best.distanceMiles) {
      best = {
        id: city.id,
        name: city.name,
        distanceMiles,
      };
    }
  }
  return best;
}

export function roundMiles(distanceMiles) {
  if (!Number.isFinite(distanceMiles)) return null;
  return Math.round(distanceMiles * 10) / 10;
}
