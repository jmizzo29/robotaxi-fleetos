import { nearbySuperchargers } from './_lib/superchargers.js';
import { parseCoordinate } from '../src/utils/nearestCity.js';

function queryValue(query, name) {
  if (!query) return undefined;
  let value;
  if (name === 'lat') value = query.lat;
  else if (name === 'lng') value = query.lng;
  else if (name === 'latitude') value = query.latitude;
  else if (name === 'longitude') value = query.longitude;
  else if (name === 'limit') value = query.limit;
  else if (name === 'radiusMiles') value = query.radiusMiles;
  else return undefined;
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const latitude = parseCoordinate(queryValue(req.query, 'lat') ?? queryValue(req.query, 'latitude'));
  const longitude = parseCoordinate(queryValue(req.query, 'lng') ?? queryValue(req.query, 'longitude'));
  const limit = Math.min(12, Math.max(1, Number(queryValue(req.query, 'limit')) || 8));
  const radiusMiles = Math.min(80, Math.max(5, Number(queryValue(req.query, 'radiusMiles')) || 40));

  try {
    const payload = await nearbySuperchargers({ latitude, longitude, limit, radiusMiles });
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=21600');
    res.status(200).json(payload);
  } catch (error) {
    console.error('superchargers lookup failed', error);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      origin: null,
      source: 'error',
      stallAvailability: 'unavailable',
      sites: [],
    });
  }
}
