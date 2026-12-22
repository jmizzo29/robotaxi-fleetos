import { nearestKnownTown, parseMapboxTown, parseNominatimTown } from '../../src/utils/localTown.js';
import { isValidLatLng, parseCoordinate } from '../../src/utils/nearestCity.js';

function mapboxToken(env = process.env) {
  return String(env.MAPBOX_TOKEN || env.VITE_MAPBOX_TOKEN || '').trim() || null;
}

export async function reverseGeocodeTown(latitude, longitude, { fetchImpl = fetch, env = process.env } = {}) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (!isValidLatLng(lat, lng)) return null;

  const token = mapboxToken(env);
  if (token) {
    try {
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng.toFixed(6)},${lat.toFixed(6)}.json?types=place,locality,neighborhood,district&limit=5&access_token=${encodeURIComponent(token)}`;
      const response = await fetchImpl(url);
      if (response.ok) {
        const town = parseMapboxTown(await response.json());
        if (town?.label) return town;
      }
    } catch {
      // Fall through to the public reverse geocoder.
    }
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&format=jsonv2&addressdetails=1`;
    const response = await fetchImpl(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'OwnerFleet/1.0 (https://ownerfleet.com; map town label)',
      },
    });
    if (response.ok) {
      const town = parseNominatimTown(await response.json());
      if (town?.label) return town;
    }
  } catch {
    // Known-town fallback below.
  }

  return nearestKnownTown(lat, lng);
}
