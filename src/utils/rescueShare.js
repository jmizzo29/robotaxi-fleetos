import { formatCoords, mapsLink } from './geoDistance';
import { vehicleBatteryPercent, vehicleStateLabel } from './vehicleDisplayUtils';
import { telemetrySourceLabel } from './stuckCar';

export const RESCUE_CHECKLIST = [
  'Photo check: walk around the car and photograph all four sides.',
  'Safe-zone check: confirm the car is not blocking traffic, a driveway, or a restricted lane.',
  'If the car cannot move, note tow or Tesla support handoff. Do not try to drive it. Cybercabs have no wheel or pedals.',
];

function clip(value, max = 80) {
  return String(value || '').replace(/[<>]/g, '').slice(0, max);
}

export function buildRescueCard({
  vehicle,
  mock = false,
  preview = false,
} = {}) {
  const name = clip(vehicle?.name || vehicle?.display_name || 'Cybercab', 40);
  const battery = vehicleBatteryPercent(vehicle);
  const status = vehicleStateLabel(vehicle);
  const lat = Number(vehicle?.latitude);
  const lng = Number(vehicle?.longitude);
  const located = Number.isFinite(lat) && Number.isFinite(lng);
  return {
    name,
    status,
    battery,
    latitude: located ? lat : null,
    longitude: located ? lng : null,
    coordsLabel: located ? formatCoords({ latitude: lat, longitude: lng }) : 'Location unknown',
    mapUrl: located ? mapsLink({ latitude: lat, longitude: lng }) : null,
    source: telemetrySourceLabel(vehicle, { mock, preview }),
    city: clip(vehicle?.city || '', 40),
    checklist: RESCUE_CHECKLIST,
    loginNote: 'No Tesla login is included.',
  };
}

export function rescueCardToText(card) {
  const lines = [
    'OwnerFleet stuck-car rescue',
    card.loginNote,
    card.source,
    '',
    card.name,
    card.city || null,
    `Status: ${card.status}`,
    `Battery: ${card.battery == null ? 'Unknown' : `${card.battery}%`}`,
    `GPS: ${card.coordsLabel}`,
    card.mapUrl,
    '',
    'Checklist',
    ...card.checklist.map((item, index) => `${index + 1}. ${item}`),
  ].filter((line) => line != null);
  return lines.join('\n');
}

export function encodeRescueHash(card) {
  const params = new URLSearchParams();
  params.set('n', card.name);
  params.set('s', card.status);
  if (card.battery != null) params.set('b', String(card.battery));
  if (card.latitude != null) params.set('lat', String(card.latitude));
  if (card.longitude != null) params.set('lng', String(card.longitude));
  if (card.city) params.set('c', card.city);
  params.set('src', card.source);
  return `#/rescue?${params.toString()}`;
}

export function decodeRescueHash(hash = '') {
  const raw = String(hash || '');
  const query = raw.includes('?') ? raw.slice(raw.indexOf('?') + 1) : '';
  const params = new URLSearchParams(query);
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  const battery = Number(params.get('b'));
  const located = Number.isFinite(lat) && Number.isFinite(lng);
  return {
    name: clip(params.get('n') || 'Cybercab', 40),
    status: clip(params.get('s') || 'Unknown', 40),
    battery: Number.isFinite(battery) ? Math.round(battery) : null,
    latitude: located ? lat : null,
    longitude: located ? lng : null,
    coordsLabel: located ? formatCoords({ latitude: lat, longitude: lng }) : 'Location unknown',
    mapUrl: located ? mapsLink({ latitude: lat, longitude: lng }) : null,
    source: clip(params.get('src') || 'Shared rescue card', 60),
    city: clip(params.get('c') || '', 40),
    checklist: RESCUE_CHECKLIST,
    loginNote: 'No Tesla login is included.',
  };
}

export function rescueShareUrl(card, origin = '') {
  const base = String(origin || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');
  return `${base}/${encodeRescueHash(card)}`.replace(/\/#/, '/#');
}
