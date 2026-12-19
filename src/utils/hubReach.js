import { ROBOTAXI_HUBS } from '../data/robotaxiMarkets';
import { batteryPercentForMiles, formatMiles, hasCoords, milesBetween } from './geoDistance';

export function allReachPoints({ hubs = ROBOTAXI_HUBS, spots = [] } = {}) {
  const ownerSpots = (Array.isArray(spots) ? spots : [])
    .filter((spot) => spot && hasCoords(spot))
    .map((spot) => ({
      ...spot,
      kind: spot.kind || 'staging',
      ownerSpot: true,
    }));
  return [...hubs.filter(hasCoords), ...ownerSpots];
}

export function nearestReachPoint(vehicle, points = []) {
  if (!hasCoords(vehicle)) return null;
  let best = null;
  for (const point of points) {
    const miles = milesBetween(vehicle, point);
    if (!Number.isFinite(miles)) continue;
    if (!best || miles < best.miles) {
      best = {
        point,
        miles,
        milesLabel: formatMiles(miles),
        batteryNeeded: batteryPercentForMiles(miles),
      };
    }
  }
  return best;
}

export function vehicleHubReach(vehicle, { hubs = ROBOTAXI_HUBS, spots = [] } = {}) {
  const nearest = nearestReachPoint(vehicle, allReachPoints({ hubs, spots }));
  if (!nearest) {
    return {
      known: false,
      miles: null,
      milesLabel: 'No GPS',
      batteryNeeded: null,
      name: null,
      ownerSpot: false,
    };
  }
  return {
    known: true,
    miles: nearest.miles,
    milesLabel: nearest.milesLabel,
    batteryNeeded: nearest.batteryNeeded,
    name: nearest.point.name,
    ownerSpot: Boolean(nearest.point.ownerSpot),
    point: nearest.point,
  };
}

export const AT_HUB_MILES = 0.35;

export function isNearReachPoint(vehicle, points, radiusMiles = AT_HUB_MILES) {
  const nearest = nearestReachPoint(vehicle, points);
  return Boolean(nearest && nearest.miles <= radiusMiles);
}
