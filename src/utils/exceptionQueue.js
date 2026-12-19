import { vehicleBatteryPercent, vehicleStateLabel } from './vehicleDisplayUtils';
import { buildFleetEconomics, ownerVehicleKey } from './ownerEconomics';
import { stuckCarSummary } from './stuckCar';

export const LOW_BATTERY_PERCENT = 40;
export const EVENING_PEAK_HOUR = 16;

export function cleaningOverdue(ops = {}, now = new Date()) {
  const everyDays = Number(ops.cleanEveryDays) > 0 ? Number(ops.cleanEveryDays) : 3;
  const tripLimit = Number(ops.cleanEveryTrips) > 0 ? Number(ops.cleanEveryTrips) : 8;
  const trips = Number(ops.tripsSinceClean);
  const tripsOver = Number.isFinite(trips) && trips >= tripLimit;
  if (!ops.lastCleanedOn) {
    return { known: false, overdue: tripsOver, everyDays, tripLimit, tripsOver };
  }
  const cleaned = new Date(ops.lastCleanedOn);
  if (Number.isNaN(cleaned.getTime())) {
    return { known: false, overdue: tripsOver, everyDays, tripLimit, tripsOver };
  }
  const dueAt = cleaned.getTime() + everyDays * 86400000;
  const daysOver = now.getTime() > dueAt;
  return { known: true, overdue: daysOver || tripsOver, everyDays, tripLimit, tripsOver, daysOver };
}

function inTheShop(vehicle) {
  const raw = String(vehicle?.status || vehicle?.state || '').toUpperCase();
  if (raw.includes('IN SERVICE')) return false;
  return raw.includes('MAINT') || raw.includes('DOWNTIME') || raw.includes('SERVICE HOLD');
}

function push(items, item) {
  items.push({
    id: `${item.key}:${item.kind}`,
    ...item,
  });
}

/**
 * Only cars that need a person right now.
 * A parked, charged, clean car stays off this list.
 */
export function buildExceptionQueue({
  realFleet = [],
  totalEarnings = 0,
  syncState = 'idle',
  trusted = false,
  costs,
  opsByVehicle = {},
  now = new Date(),
  spots = [],
  mock = false,
  preview = false,
} = {}) {
  const economics = buildFleetEconomics({ realFleet, totalEarnings, syncState, costs, trusted });
  const items = [];

  for (const row of economics.rows) {
    const vehicle = row.vehicle;
    const key = row.key;
    const ops = opsByVehicle[key] || opsByVehicle[vehicle?.vin] || opsByVehicle[vehicle?.id] || {};
    const state = vehicleStateLabel(vehicle);
    const battery = vehicleBatteryPercent(vehicle);
    const name = row.name;

    const stuck = stuckCarSummary(vehicle, { spots, mock, preview });
    if (stuck.stuck) {
      push(items, {
        key,
        kind: 'stuck',
        kindLabel: 'Stuck car',
        title: `${name} is idle away from a charger`,
        detail: `${stuck.reason} ${stuck.source}. Cybercabs have no wheel or pedals, so a person has to go to the car.`,
        action: 'rescue',
        actionLabel: 'Rescue',
        vehicle,
        source: stuck.source,
      });
    }

    if (state === 'Asleep' || state === 'Offline') {
      push(items, {
        key,
        kind: 'asleep',
        kindLabel: state === 'Asleep' ? 'Asleep' : 'Offline',
        title: `${name} is ${state.toLowerCase()}`,
        detail: 'No live trip is coming in until the car wakes. This is not an earnings figure.',
        action: 'wake',
        actionLabel: 'Wake & sync',
        vehicle,
      });
    }

    if (battery != null && battery < LOW_BATTERY_PERCENT && state !== 'Charging') {
      const beforePeak = now.getHours() < EVENING_PEAK_HOUR;
      push(items, {
        key,
        kind: 'battery',
        kindLabel: 'Low battery',
        title: `${name} is at ${battery}%`,
        detail: beforePeak
          ? `Under your ${LOW_BATTERY_PERCENT}% line, before the 4:00 PM peak. Tesla is not contacted until you confirm.`
          : `Under your ${LOW_BATTERY_PERCENT}% line. Tesla is not contacted until you confirm.`,
        action: 'charge',
        actionLabel: 'Queue charging',
        vehicle,
      });
    }

    if (ops.downtime) {
      push(items, {
        key,
        kind: 'downtime',
        kindLabel: 'Downtime',
        title: `${name} is marked out of service`,
        detail: ops.downtimeNote || 'You marked this car down. It stays quiet for earning until you clear it.',
        action: 'clear-downtime',
        actionLabel: 'Mark available',
        vehicle,
      });
    } else if (inTheShop(vehicle)) {
      push(items, {
        key,
        kind: 'service',
        kindLabel: 'Service',
        title: `${name} looks like it is in service`,
        detail: 'Telemetry says maintenance or downtime, not a live trip.',
        action: 'view',
        actionLabel: 'View car',
        vehicle,
      });
    }

    const cleaning = cleaningOverdue(ops, now);
    if (cleaning.overdue) {
      const why = cleaning.tripsOver
        ? `${ops.tripsSinceClean} trips since the last clean, past your ${cleaning.tripLimit}-trip line.`
        : `Last clean ${ops.lastCleanedOn} is past your ${cleaning.everyDays}-day line.`;
      push(items, {
        key,
        kind: 'cleaning',
        kindLabel: 'Cleaning',
        title: `${name} is due for a clean`,
        detail: `${why} Your cleaner does not need your Tesla login.`,
        action: 'crew',
        actionLabel: 'Hand off',
        vehicle,
      });
    }

    if (row.grossLive && Number.isFinite(row.net) && row.net < 0) {
      push(items, {
        key,
        kind: 'earning',
        kindLabel: 'Under cost',
        title: `${name} is under today’s costs`,
        detail: `Live gross ${row.verifiedGross.toFixed(2)} minus modeled daily cost ${row.dailyCost.toFixed(2)}. The cost side is your assumption, not a Tesla bill.`,
        action: 'costs',
        actionLabel: 'Review costs',
        vehicle,
      });
    }
  }

  return {
    items,
    quietCount: Math.max(0, economics.rows.length - new Set(items.map((item) => item.key)).size),
    vehicleCount: economics.rows.length,
    economics,
  };
}

export function vehicleOpsKey(vehicle, index = 0) {
  return ownerVehicleKey(vehicle, index);
}
