import { cityById } from '../data/robotaxiMarkets.js';
import { OWNER_OPS_KEY, readOwnerOps } from '../services/ownerOpsStore.js';
import { isValidLatLng, parseCoordinate } from './nearestCity.js';
import { originKey, pickVehicleGpsOrigin, readVehicleGps } from './vehicleGps.js';

export const MAP_LOCATION_PRIORITY = ['vehicle', 'cached', 'home', 'ip'];

function finiteOrigin(latitude, longitude, source, extras = {}) {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (!isValidLatLng(lat, lng)) return null;
  return {
    latitude: lat,
    longitude: lng,
    source,
    ...extras,
  };
}

export function originFromVehicleGps(vehicles = [], { cached = false } = {}) {
  const gps = pickVehicleGpsOrigin(vehicles);
  if (!gps) return null;
  const vehicle = gps.vehicle;
  const isCached = cached || Boolean(vehicle?.gpsLastKnown);
  return finiteOrigin(gps.latitude, gps.longitude, isCached ? 'cached' : 'vehicle', {
    vehicle,
    townLabel: vehicle?.city || null,
  });
}

export function readSavedHomeCity() {
  if (typeof window === 'undefined') return null;
  try {
    if (!window.localStorage.getItem(OWNER_OPS_KEY)) return null;
  } catch {
    return null;
  }
  const ops = readOwnerOps();
  if (!ops?.homeCity || ops.homeCity === 'all') return null;
  const city = cityById(ops.homeCity);
  if (!city?.id) return null;
  return city;
}

export function originFromHomeCity(homeCity, { saved = true } = {}) {
  if (!saved || !homeCity || homeCity === 'all') return null;
  const city = typeof homeCity === 'string' ? cityById(homeCity) : homeCity;
  if (!city?.id) return null;
  return finiteOrigin(city.latitude, city.longitude, 'home', {
    cityId: city.id,
    cityName: city.name,
    townLabel: city.state ? `${city.name}, ${city.state}` : city.name,
  });
}

export function originFromIpGeo(ipOrigin) {
  if (!ipOrigin) return null;
  const direct = finiteOrigin(ipOrigin.latitude, ipOrigin.longitude, 'ip', {
    cityId: ipOrigin.cityId || null,
    cityName: ipOrigin.cityName || null,
    townLabel: ipOrigin.town?.label || null,
  });
  if (direct) return direct;
  if (!ipOrigin.cityId) return null;
  const city = cityById(ipOrigin.cityId);
  return finiteOrigin(city?.latitude, city?.longitude, 'ip', {
    cityId: city.id,
    cityName: city.name,
    townLabel: ipOrigin.town?.label || (city.state ? `${city.name}, ${city.state}` : city.name),
  });
}

export function originFromPhoneGps(coords) {
  return finiteOrigin(coords?.latitude, coords?.longitude, 'phone');
}

export function pickMapLocationOrigin({
  vehicles = [],
  phoneOrigin = null,
  homeCity = null,
  homeCitySaved = false,
  ipOrigin = null,
} = {}) {
  const liveVehicles = (Array.isArray(vehicles) ? vehicles : []).filter((vehicle) => (
    readVehicleGps(vehicle) && !vehicle?.gpsLastKnown
  ));
  const cachedVehicles = (Array.isArray(vehicles) ? vehicles : []).filter((vehicle) => (
    readVehicleGps(vehicle) && vehicle?.gpsLastKnown
  ));

  return originFromVehicleGps(liveVehicles)
    || originFromVehicleGps(cachedVehicles, { cached: true })
    || originFromPhoneGps(phoneOrigin)
    || originFromHomeCity(homeCity, { saved: homeCitySaved || Boolean(homeCity && homeCity !== 'all') })
    || originFromIpGeo(ipOrigin)
    || null;
}

export function mapLocationOriginKey(origin) {
  return originKey(origin);
}
