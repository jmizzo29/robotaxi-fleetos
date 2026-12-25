import { DEFAULT_EXCEPTION_RULES, isDismissedToday } from '../services/ownerExceptionRulesStore';
import {
  isVehiclePluggedIn,
  isVehicleSleeping,
  isVehicleUnplugged,
  vehicleOdometerMiles,
  vehiclePresenceLabel,
  vehicleSyncedAt,
  vehicleVinKey,
} from './todayFleetSnapshot';
import { vehicleBatteryPercent, vehicleDisplayName } from './vehicleDisplayUtils';
import {
  DEFAULT_TIRE_PSI_MIN,
  extractSoftwareUpdate,
  formatLowTireTitle,
  lowTireReadings,
  softwareUpdateIsReady,
} from './teslaVehicleHealth';

export const EXCEPTION_KINDS = {
  BATTERY: 'battery',
  CLEANING: 'cleaning',
  STALE: 'stale',
  TIRES: 'tires',
  SOFTWARE: 'software',
};

function hoursBetween(later, earlier) {
  return (later.getTime() - earlier.getTime()) / (60 * 60 * 1000);
}

function parseDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function evaluateLowBatteryUnplugged(vehicle, rules = DEFAULT_EXCEPTION_RULES) {
  const threshold = Number(rules.batteryLowPercent) || DEFAULT_EXCEPTION_RULES.batteryLowPercent;
  const battery = vehicleBatteryPercent(vehicle);
  if (battery == null || battery >= threshold) return null;
  if (isVehiclePluggedIn(vehicle)) return null;
  if (!isVehicleUnplugged(vehicle)) return null;

  const name = vehicleDisplayName(vehicle);
  return {
    kind: EXCEPTION_KINDS.BATTERY,
    title: `${name} is at ${battery}% and unplugged`,
    detail: `Battery is under your ${threshold}% line while the car is unplugged. Plug in or sync Tesla before the next trip.`,
    action: 'sync',
    actionLabel: 'Sync now',
  };
}

export function evaluateCleaningOverdue(vehicle, cleaningLog = {}, rules = DEFAULT_EXCEPTION_RULES, now = new Date()) {
  const everyMiles = Number(rules.cleanEveryMiles) || DEFAULT_EXCEPTION_RULES.cleanEveryMiles;
  const everyDays = Number(rules.cleanEveryDays) || DEFAULT_EXCEPTION_RULES.cleanEveryDays;
  const name = vehicleDisplayName(vehicle);
  const odometer = vehicleOdometerMiles(vehicle);
  const cleanedAt = parseDate(cleaningLog?.cleanedAt);
  const cleanedOdometer = Number(cleaningLog?.odometer);
  const hasOdometerLog = Number.isFinite(cleanedOdometer);

  if (!cleanedAt) {
    return {
      kind: EXCEPTION_KINDS.CLEANING,
      title: `${name} has no cleaning logged yet`,
      detail: `Log a cabin check every ${everyMiles} mi or ${everyDays} days. Mark cleaned records the current odometer and time.`,
      action: 'clean',
      actionLabel: 'Log cleaned',
    };
  }

  const days = hoursBetween(now, cleanedAt) / 24;
  const miles = odometer != null && hasOdometerLog ? odometer - cleanedOdometer : null;
  const daysOver = days >= everyDays;
  const milesOver = miles != null && miles >= everyMiles;
  if (!daysOver && !milesOver) return null;

  const why = milesOver
    ? `${Math.round(miles)} mi since the last clean, past your ${everyMiles} mi line.`
    : `${Math.max(1, Math.round(days))} days since the last clean, past your ${everyDays}-day line.`;

  return {
    kind: EXCEPTION_KINDS.CLEANING,
    title: `${name} is due for a cabin check`,
    detail: why,
    action: 'clean',
    actionLabel: 'Log cleaned',
  };
}

export function evaluateStaleSync(vehicle, rules = DEFAULT_EXCEPTION_RULES, now = new Date(), realSyncStatus = null) {
  const staleHours = Number(rules.staleSyncHours) || DEFAULT_EXCEPTION_RULES.staleSyncHours;
  const threshold = Number(rules.batteryLowPercent) || DEFAULT_EXCEPTION_RULES.batteryLowPercent;
  const name = vehicleDisplayName(vehicle);
  const synced = parseDate(vehicleSyncedAt(vehicle, realSyncStatus));
  const sleeping = isVehicleSleeping(vehicle);
  const battery = vehicleBatteryPercent(vehicle);
  const presence = vehiclePresenceLabel(vehicle);

  if (sleeping && battery != null && battery < threshold) {
    return {
      kind: EXCEPTION_KINDS.STALE,
      title: `${name} is ${presence.toLowerCase()} with low battery`,
      detail: `Last known battery is ${battery}%. OwnerFleet did not wake the car. Sync Tesla to refresh cached state.`,
      action: 'sync',
      actionLabel: 'Sync now',
    };
  }

  if (!synced) {
    return {
      kind: EXCEPTION_KINDS.STALE,
      title: `${name} has no recent Tesla sync`,
      detail: 'OwnerFleet has no last-synced timestamp for this car. Sync Tesla to load current state.',
      action: 'sync',
      actionLabel: 'Sync now',
    };
  }

  const ageHours = hoursBetween(now, synced);
  if (ageHours < staleHours) return null;

  const hours = Math.max(staleHours, Math.round(ageHours));
  return {
    kind: EXCEPTION_KINDS.STALE,
    title: `${name} sync is stale`,
    detail: `Last sync was about ${hours} hour${hours === 1 ? '' : 's'} ago, past your ${staleHours}-hour line.`,
    action: 'sync',
    actionLabel: 'Sync now',
  };
}

export function evaluateLowTirePressure(vehicle, rules = DEFAULT_EXCEPTION_RULES) {
  const threshold = Number(rules.tirePsiMin) || DEFAULT_EXCEPTION_RULES.tirePsiMin || DEFAULT_TIRE_PSI_MIN;
  const tires = lowTireReadings(vehicle, threshold);
  if (!tires.length) return null;
  const name = vehicleDisplayName(vehicle);
  const title = formatLowTireTitle(name, tires);
  const detail = tires.map((tire) => {
    const psi = tire.psi != null ? `${tire.psi} PSI` : 'warning reported';
    const flag = tire.hardWarning ? 'hard warning' : tire.softWarning ? 'soft warning' : `under ${threshold} PSI`;
    return `${tire.label} ${psi} (${flag})`;
  }).join('. ');
  return {
    kind: EXCEPTION_KINDS.TIRES,
    title: tires.length === 1 ? `${name}: ${title}` : title,
    detail: `${detail}. Check tire pressure from the last Tesla reading.`,
    action: 'sync',
    actionLabel: 'Sync now',
  };
}

export function evaluateSoftwareUpdateReady(vehicle) {
  const update = extractSoftwareUpdate(vehicle);
  if (!softwareUpdateIsReady(update)) return null;
  const name = vehicleDisplayName(vehicle);
  const version = update.version ? ` ${update.version}` : '';
  const scheduled = update.status === 'scheduled';
  return {
    kind: EXCEPTION_KINDS.SOFTWARE,
    title: scheduled
      ? `${name} software update${version} is scheduled`
      : `${name} software update${version} is ready`,
    detail: scheduled
      ? 'Tesla reports a scheduled software update. This is a notice, not an urgent fault.'
      : 'Tesla reports a software update available. This is a notice, not an urgent fault.',
    action: 'sync',
    actionLabel: 'Sync now',
    tone: 'notice',
  };
}

export function evaluateVehicleExceptions(vehicle, {
  rules = DEFAULT_EXCEPTION_RULES,
  cleaning = {},
  dismissed = {},
  now = new Date(),
  realSyncStatus = null,
  index = 0,
} = {}) {
  if (!vehicle) return [];
  const key = vehicleVinKey(vehicle, index);
  const day = now.toISOString().slice(0, 10);
  const hits = [
    evaluateLowBatteryUnplugged(vehicle, rules),
    evaluateLowTirePressure(vehicle, rules),
    evaluateCleaningOverdue(vehicle, cleaning[key] || cleaning[vehicle.vin] || {}, rules, now),
    evaluateStaleSync(vehicle, rules, now, realSyncStatus),
    evaluateSoftwareUpdateReady(vehicle),
  ].filter(Boolean);

  return hits
    .map((hit) => ({
      ...hit,
      id: `${key}:${hit.kind}`,
      vehicleKey: key,
      vin: vehicle.vin || null,
      vehicleName: vehicleDisplayName(vehicle),
      vehicle,
    }))
    .filter((hit) => !isDismissedToday(dismissed, hit.id, day));
}

export function evaluateFleetExceptions(realFleet = [], options = {}) {
  const list = Array.isArray(realFleet) ? realFleet : [];
  return list.flatMap((vehicle, index) => evaluateVehicleExceptions(vehicle, { ...options, index }));
}
