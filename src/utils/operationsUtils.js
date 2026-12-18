import { getCommandAiPlan } from './commandHomeUtils';
import {
  getCommandFleetStatusStrip,
  getCommandOperationalSource,
  vehicleBatteryPercent,
  vehicleStateLabel,
} from './vehicleDisplayUtils';
import { getMonumentAction } from './monumentUtils';

function cabLabel(vehicle, index) {
  if (vehicle?.isReal) {
    const name = vehicle.display_name || vehicle.name;
    if (name) return name;
  }
  const id = String(vehicle?.id || vehicle?.name || '');
  const carMatch = id.match(/CAR-(\d+)/i);
  if (carMatch) return `CAB-${carMatch[1].padStart(2, '0')}`;
  const match = id.match(/\d+/);
  if (match) return `CAB-${String(match[0]).padStart(2, '0')}`;
  return `CAB-${String(index + 1).padStart(2, '0')}`;
}

function ownerCityLabel(fleet = []) {
  const city = fleet.find((vehicle) => vehicle.city)?.city;
  return city ? String(city).split(',')[0].trim() : 'Orlando';
}

function vehicleKey(vehicle, index) {
  return vehicle?.vin || vehicle?.id || `vehicle-${index}`;
}

function needsCharge(vehicle) {
  const battery = vehicleBatteryPercent(vehicle);
  const state = vehicleStateLabel(vehicle);
  if (state === 'Charging') return false;
  return battery !== null && battery < 55;
}

function isAlertVehicle(vehicle) {
  const state = vehicleStateLabel(vehicle);
  const raw = String(vehicle?.status || '').toUpperCase();
  if (raw.includes('IN SERVICE')) return false;
  return state === 'Offline' || state === 'Asleep' || raw.includes('MAINT') || raw.includes('DOWNTIME') || raw.includes('SERVICE');
}

function needsPlan(vehicle) {
  return needsCharge(vehicle) || isAlertVehicle(vehicle);
}

function buildPlanRow(vehicle, index) {
  const cab = cabLabel(vehicle, index);
  const battery = vehicleBatteryPercent(vehicle);

  if (needsCharge(vehicle)) {
    return {
      cab,
      event: 'Charge first',
      value: battery !== null ? `${battery}%` : 'Low',
      tone: 'alert',
      vehicle,
      note: 'Battery is under 55%. No dollar bonus is attached.',
    };
  }

  const state = vehicleStateLabel(vehicle);
  return {
    cab,
    event: state === 'Offline' || state === 'Asleep' ? `${state}` : 'Needs a look',
    value: 'Review',
    tone: 'alert',
    vehicle,
    note: 'No modeled dollar figure. This row is a status, not earnings.',
  };
}

function buildChargeRow(vehicle, index) {
  const cab = cabLabel(vehicle, index);
  const battery = vehicleBatteryPercent(vehicle);
  return {
    cab,
    event: 'Needs a charge',
    value: battery !== null ? `${battery}%` : '—',
    tone: 'alert',
    vehicle,
    note: 'Distance to a charger is not live here.',
  };
}

function buildAlertRow(vehicle, index) {
  const cab = cabLabel(vehicle, index);
  const state = vehicleStateLabel(vehicle);
  const raw = String(vehicle?.status || '').toUpperCase();

  if (state === 'Offline' || state === 'Asleep') {
    return { cab, event: 'Offline unexpectedly', value: 'Review', tone: 'alert', vehicle };
  }
  if (raw.includes('SERVICE')) {
    return { cab, event: 'Service hold', value: 'Clear', tone: 'alert', vehicle };
  }

  return { cab, event: 'Needs attention', value: 'Review', tone: 'alert', vehicle };
}

/** Convoy counts for O3 Plan tab tiles. */
export function getOperationsConvoy(
  fleet,
  realFleet,
  totalEarnings,
  syncState,
  realSyncStatus,
  commandQueue = [],
) {
  const source = getCommandOperationalSource(fleet, realFleet, totalEarnings, syncState);
  const strip = getCommandFleetStatusStrip(fleet, realFleet, totalEarnings, syncState);
  const total = source.length || fleet.length || 0;
  const plan = new Set();
  const charge = new Set();
  const alert = new Set();
  const action = new Set();

  source.forEach((vehicle, index) => {
    const key = vehicleKey(vehicle, index);
    if (needsPlan(vehicle)) {
      plan.add(key);
      action.add(key);
    }
    if (needsCharge(vehicle)) {
      charge.add(key);
      action.add(key);
    }
    if (isAlertVehicle(vehicle)) {
      alert.add(key);
      action.add(key);
    }
  });

  let planCount = plan.size;
  let chargeCount = charge.size;
  let alertCount = alert.size;
  let actionCount = action.size;

  const aiPlan = getCommandAiPlan(fleet, realFleet, realSyncStatus, commandQueue, totalEarnings);

  return {
    total,
    actionCount,
    plan: planCount,
    charge: chargeCount,
    alert: alertCount,
    city: ownerCityLabel(fleet),
    strip,
    planSummary: aiPlan,
  };
}

export function getOperationsHero(convoy, tab = 'plan') {
  const { total, actionCount, charge, alert, city } = convoy;

  if (tab === 'charge') {
    return {
      label: 'CHARGE',
      amount: String(charge),
      subline: `vehicles below 55% · ${city}`,
      labelColor: null,
      amountColor: 'projected',
    };
  }

  if (tab === 'alerts') {
    return {
      label: 'ALERTS',
      amount: String(alert),
      subline: `needs attention · ${city}`,
      labelColor: null,
      amountColor: 'projected',
    };
  }

  return {
    label: 'OPERATIONS',
    amount: `${actionCount}/${total || actionCount}`,
    subline: `need action · ${city}`,
    labelColor: null,
    amountColor: 'action',
  };
}

export function getOperationsFooterLine(convoy, tab, actionDone = '') {
  if (actionDone) return actionDone;

  const { planSummary, strip } = convoy;
  const offline = Number(strip?.offline?.value) || 0;

  if (tab === 'charge') {
    const count = convoy.charge || 0;
    if (!count) return 'No vehicle is under the charge line.';
    return count === 1
      ? 'One vehicle is low. Tesla is contacted only after you confirm.'
      : `${count} vehicles are low. Tesla is contacted only after you confirm.`;
  }

  if (tab === 'alerts') {
    return offline > 0
      ? 'Resolve offline CAB before evening peak.'
      : 'Review alerts before tonight\'s plan.';
  }

  const summary = planSummary?.summary || 'Stage vehicles for tonight\'s demand window.';
  return summary.endsWith('.') ? summary : `${summary}.`;
}

export function getOperationsAction(fleet, realFleet, realSyncStatus, commandQueue, totalEarnings) {
  return getMonumentAction(fleet, realFleet, realSyncStatus, commandQueue, totalEarnings);
}

export function getPlanDetailPayload(fleet, realFleet, totalEarnings, syncState) {
  const source = getCommandOperationalSource(fleet, realFleet, totalEarnings, syncState);
  const rows = source
    .filter((vehicle) => needsPlan(vehicle))
    .slice(0, 6)
    .map((vehicle, index) => buildPlanRow(vehicle, index));

  return {
    title: 'Tonight',
    amount: String(rows.length),
    subtitle: rows.length
      ? 'Cars that need a look. No guessed dollar bonus.'
      : 'Nothing needs a plan.',
    rows,
  };
}

export function getChargeLedgerRows(fleet, realFleet, totalEarnings, syncState, limit = 4) {
  const source = getCommandOperationalSource(fleet, realFleet, totalEarnings, syncState);
  return source
    .filter(needsCharge)
    .slice(0, limit)
    .map((vehicle, index) => buildChargeRow(vehicle, index));
}

export function getAlertsLedgerRows(fleet, realFleet, totalEarnings, syncState, limit = 4) {
  const source = getCommandOperationalSource(fleet, realFleet, totalEarnings, syncState);
  const rows = source
    .filter(isAlertVehicle)
    .slice(0, limit)
    .map((vehicle, index) => buildAlertRow(vehicle, index));

  return rows;
}

export function routeToOperationsTab(route) {
  if (route === 'charging') return 'charge';
  if (route === 'alerts') return 'alerts';
  return 'plan';
}
