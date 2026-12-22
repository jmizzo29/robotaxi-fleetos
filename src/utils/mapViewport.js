import { haversineMiles, isValidLatLng, parseCoordinate } from './nearestCity.js';

const LOCAL_RADIUS_MILES = 20;

function asPoint(item) {
  const latitude = parseCoordinate(item?.latitude);
  const longitude = parseCoordinate(item?.longitude);
  if (!isValidLatLng(latitude, longitude)) return null;
  return { latitude, longitude };
}

export function zoomForSpanMiles(spanMiles) {
  if (!Number.isFinite(spanMiles) || spanMiles < 3) return 12;
  if (spanMiles < 8) return 11.2;
  if (spanMiles < 16) return 10.4;
  if (spanMiles < 24) return 9.8;
  if (spanMiles < 36) return 9.2;
  return 8.6;
}

export function fitPointsView(points = [], { fallback = null, localRadiusMiles = LOCAL_RADIUS_MILES } = {}) {
  const valid = points.map(asPoint).filter(Boolean);
  if (valid.length === 0) {
    if (fallback && isValidLatLng(Number(fallback.latitude), Number(fallback.longitude))) {
      return {
        longitude: Number(fallback.longitude),
        latitude: Number(fallback.latitude),
        zoom: fallback.zoom || 10,
      };
    }
    return null;
  }

  if (valid.length === 1) {
    return {
      longitude: valid[0].longitude,
      latitude: valid[0].latitude,
      zoom: zoomForSpanMiles(localRadiusMiles),
    };
  }

  const lats = valid.map((point) => point.latitude);
  const lngs = valid.map((point) => point.longitude);
  const latitude = (Math.min(...lats) + Math.max(...lats)) / 2;
  const longitude = (Math.min(...lngs) + Math.max(...lngs)) / 2;
  const spanMiles = Math.max(
    haversineMiles(Math.min(...lats), longitude, Math.max(...lats), longitude),
    haversineMiles(latitude, Math.min(...lngs), latitude, Math.max(...lngs)),
  );

  return {
    latitude,
    longitude,
    zoom: zoomForSpanMiles(Math.max(spanMiles, 8)),
  };
}

export function localFitPoints(vehicles = [], chargers = [], { radiusMiles = 25, chargerLimit = 5 } = {}) {
  const vehiclePoints = vehicles.map(asPoint).filter(Boolean);
  if (vehiclePoints.length === 0) return [];
  const origin = vehiclePoints[0];
  const nearbyChargers = (Array.isArray(chargers) ? chargers : [])
    .map((charger) => {
      const point = asPoint(charger);
      if (!point) return null;
      return { ...point, miles: haversineMiles(origin.latitude, origin.longitude, point.latitude, point.longitude) };
    })
    .filter((charger) => charger && charger.miles <= radiusMiles)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, chargerLimit);

  return [...vehiclePoints, ...nearbyChargers];
}

export { LOCAL_RADIUS_MILES };
