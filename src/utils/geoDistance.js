const EARTH_MILES = 3958.8;

export function hasCoords(point) {
  const lat = Number(point?.latitude);
  const lng = Number(point?.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng);
}

export function milesBetween(a, b) {
  if (!hasCoords(a) || !hasCoords(b)) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(Number(b.latitude) - Number(a.latitude));
  const dLng = toRad(Number(b.longitude) - Number(a.longitude));
  const lat1 = toRad(Number(a.latitude));
  const lat2 = toRad(Number(b.latitude));
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_MILES * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatMiles(miles) {
  if (!Number.isFinite(miles)) return '—';
  if (miles < 0.1) return 'Under 0.1 mi';
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}

/** Rough Cybercab-style estimate. Labeled as modeled wherever it is shown. */
export function batteryPercentForMiles(miles, { reserve = 8, milesPerPercent = 2.4 } = {}) {
  if (!Number.isFinite(miles) || miles < 0) return null;
  return Math.min(100, Math.ceil(miles / milesPerPercent) + reserve);
}

export function mapsLink(point) {
  if (!hasCoords(point)) return null;
  const lat = Number(point.latitude).toFixed(6);
  const lng = Number(point.longitude).toFixed(6);
  return `https://maps.google.com/?q=${lat},${lng}`;
}

export function directionsLink(point, userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '') {
  if (!hasCoords(point)) return null;
  const lat = Number(point.latitude).toFixed(6);
  const lng = Number(point.longitude).toFixed(6);
  if (/iPhone|iPad|iPod/i.test(userAgent)) {
    return `https://maps.apple.com/?daddr=${lat},${lng}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function formatCoords(point) {
  if (!hasCoords(point)) return 'Location unknown';
  return `${Number(point.latitude).toFixed(5)}, ${Number(point.longitude).toFixed(5)}`;
}
