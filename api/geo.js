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

function undetected(region = null) {
  return {
    detected: false,
    cityId: null,
    cityName: null,
    distanceMiles: null,
    source: 'fallback',
    region,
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
  };
}

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  res.setHeader('Cache-Control', 'no-store');
  try {
    res.status(200).json(detectCityFromHeaders(req.headers || {}));
  } catch {
    res.status(200).json(undetected());
  }
}
