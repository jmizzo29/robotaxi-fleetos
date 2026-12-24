import { reverseGeocodeTown } from './_lib/reverseGeocode.js';
import { nearestMarketCity, parseCoordinate, roundMiles } from '../src/utils/nearestCity.js';

function firstHeader(value) {
  if (Array.isArray(value)) return value[0];
  return value;
}

function headerValue(headers, name) {
  if (name === 'x-vercel-ip-latitude') return firstHeader(headers['x-vercel-ip-latitude']);
  if (name === 'x-vercel-ip-longitude') return firstHeader(headers['x-vercel-ip-longitude']);
  if (name === 'x-vercel-ip-city') return firstHeader(headers['x-vercel-ip-city']);
  if (name === 'x-vercel-ip-country-region') return firstHeader(headers['x-vercel-ip-country-region']);
  return undefined;
}

function queryValue(query, name) {
  if (!query) return undefined;
  let value;
  if (name === 'lat') value = query.lat;
  else if (name === 'lng') value = query.lng;
  else if (name === 'latitude') value = query.latitude;
  else if (name === 'longitude') value = query.longitude;
  else return undefined;
  if (Array.isArray(value)) return value[0];
  return value;
}

function undetected(region = null) {
  return {
    detected: false,
    cityId: null,
    cityName: null,
    distanceMiles: null,
    source: 'fallback',
    region,
    town: null,
    latitude: null,
    longitude: null,
  };
}

export function detectCityFromHeaders(headers = {}) {
  const latitude = parseCoordinate(headerValue(headers, 'x-vercel-ip-latitude'));
  const longitude = parseCoordinate(headerValue(headers, 'x-vercel-ip-longitude'));
  const vercelCity = String(headerValue(headers, 'x-vercel-ip-city') || '').trim() || null;
  const countryRegion = String(headerValue(headers, 'x-vercel-ip-country-region') || '').trim() || null;
  const region = [vercelCity, countryRegion].filter(Boolean).join(', ') || null;

  const nearest = nearestMarketCity(latitude, longitude);
  if (!nearest) return undetected(region);

  return {
    detected: true,
    cityId: nearest.id,
    cityName: nearest.name,
    distanceMiles: roundMiles(nearest.distanceMiles),
    source: 'vercel-ip',
    region,
    town: region ? { label: region, name: vercelCity, state: countryRegion, source: 'vercel-ip' } : null,
    latitude,
    longitude,
  };
}

export async function detectTownFromQuery(query = {}, options = {}) {
  const latitude = parseCoordinate(queryValue(query, 'lat') ?? queryValue(query, 'latitude'));
  const longitude = parseCoordinate(queryValue(query, 'lng') ?? queryValue(query, 'longitude'));
  if (latitude == null || longitude == null) return null;

  const town = await reverseGeocodeTown(latitude, longitude, options);
  const nearest = nearestMarketCity(latitude, longitude);
  return {
    detected: Boolean(town?.label || nearest),
    cityId: nearest?.id || null,
    cityName: nearest?.name || null,
    distanceMiles: nearest ? roundMiles(nearest.distanceMiles) : null,
    source: town?.source || 'coordinates',
    region: town?.label || null,
    town: town || null,
    latitude,
    longitude,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  res.setHeader('Cache-Control', 'no-store');
  try {
    const fromQuery = await detectTownFromQuery(req.query || {});
    if (fromQuery) {
      res.status(200).json(fromQuery);
      return;
    }
    res.status(200).json(detectCityFromHeaders(req.headers || {}));
  } catch {
    res.status(200).json(undetected());
  }
}
