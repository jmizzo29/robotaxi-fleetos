import { isValidLatLng, parseCoordinate } from './nearestCity.js';

export function readVehicleGps(vehicle) {
  if (!vehicle || typeof vehicle !== 'object') return null;
  const latitude = parseCoordinate(
    vehicle.latitude
      ?? vehicle.drive_state?.latitude
      ?? vehicle.location_data?.latitude,
  );
  const longitude = parseCoordinate(
    vehicle.longitude
      ?? vehicle.drive_state?.longitude
      ?? vehicle.location_data?.longitude,
  );
  if (!isValidLatLng(latitude, longitude)) return null;
  if (latitude === 0 && longitude === 0) return null;
  return { latitude, longitude, vehicle };
}

export function pickVehicleGpsOrigin(vehicles = []) {
  const list = Array.isArray(vehicles) ? vehicles : [];
  for (const vehicle of list) {
    const gps = readVehicleGps(vehicle);
    if (gps) return gps;
  }
  return null;
}

export function originKey(origin) {
  if (!origin) return '';
  const latitude = parseCoordinate(origin.latitude);
  const longitude = parseCoordinate(origin.longitude);
  if (!isValidLatLng(latitude, longitude)) return '';
  return `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
}
