import { vehicleBatteryPercent, vehicleStateLabel } from './vehicleDisplayUtils';
import { cleaningOverdue } from './exceptionQueue';
import { ownerVehicleKey } from './ownerEconomics';

export const DEFAULT_AUTOMATIONS = [
  {
    id: 'off-peak-charge',
    title: 'Charge before the rush',
    plain: 'If the battery is under your line before 4:00 PM, OwnerFleet recommends charging while the car is still free.',
    enabled: true,
    mode: 'preview',
    batteryBelow: 50,
  },
  {
    id: 'cleaner-after-trips',
    title: 'Tell the cleaner after a set number of trips',
    plain: 'After this many trips since the last clean, OwnerFleet asks you to hand the car to your cleaner.',
    enabled: true,
    mode: 'preview',
    trips: 8,
  },
  {
    id: 'margin-drop',
    title: 'Warn me if the day’s margin drops',
    plain: 'If net for the day is under your line, OwnerFleet flags it. Costs are your assumptions. Gross is live only when Tesla has reported revenue.',
    enabled: true,
    mode: 'preview',
    dailyNetFloor: 0,
  },
  {
    id: 'weather-pause',
    title: 'Pause for weather or the service area',
    plain: 'OwnerFleet can recommend leaving the car parked. It does not move the car, and it does not invent a storm.',
    enabled: false,
    mode: 'preview',
  },
];

export function sanitizeAutomations(input) {
  const source = Array.isArray(input) ? input : [];
  return DEFAULT_AUTOMATIONS.map((fallback) => {
    const match = source.find((entry) => entry?.id === fallback.id) || {};
    const batteryBelow = Number(match.batteryBelow);
    const trips = Number(match.trips);
    const dailyNetFloor = Number(match.dailyNetFloor);
    return {
      ...fallback,
      enabled: typeof match.enabled === 'boolean' ? match.enabled : fallback.enabled,
      mode: match.mode === 'live' ? 'live' : 'preview',
      batteryBelow: Number.isFinite(batteryBelow) ? Math.min(100, Math.max(5, Math.round(batteryBelow))) : fallback.batteryBelow,
      trips: Number.isFinite(trips) ? Math.min(100, Math.max(1, Math.round(trips))) : fallback.trips,
      dailyNetFloor: Number.isFinite(dailyNetFloor) ? dailyNetFloor : fallback.dailyNetFloor,
    };
  });
}

function modeSentence(rule) {
  if (rule.mode === 'live') {
    return 'This rule is armed for Tesla, but nothing is sent until you confirm.';
  }
  return 'Recommendation only. Tesla was not contacted.';
}

function vehicleName(vehicle) {
  return vehicle?.name || vehicle?.display_name || 'Tesla';
}

export function evaluateAutomations({
  realFleet = [],
  automations,
  opsByVehicle = {},
  economics = null,
  now = new Date(),
  weather = null,
} = {}) {
  const rules = sanitizeAutomations(automations);
  const vehicles = (Array.isArray(realFleet) ? realFleet : []).filter((vehicle) => vehicle && vehicle.isReal !== false);
  const logs = [];
  const recommendations = [];
  const hour = now.getHours();

  for (const rule of rules) {
    if (!rule.enabled) {
      logs.push({
        ruleId: rule.id,
        outcome: 'checked',
        mode: rule.mode,
        text: `${rule.title} is off, so OwnerFleet skipped it.`,
      });
      continue;
    }

    if (rule.id === 'off-peak-charge') {
      const low = vehicles.filter((vehicle) => {
        const battery = vehicleBatteryPercent(vehicle);
        return battery != null && battery < rule.batteryBelow && vehicleStateLabel(vehicle) !== 'Charging';
      });
      if (!vehicles.length) {
        logs.push({
          ruleId: rule.id,
          outcome: 'checked',
          mode: rule.mode,
          text: `OwnerFleet checked charge-before-rush. No Tesla is connected, so there is nothing to charge. ${modeSentence(rule)}`,
        });
      } else if (hour >= 16) {
        logs.push({
          ruleId: rule.id,
          outcome: 'checked',
          mode: rule.mode,
          text: `OwnerFleet checked charge-before-rush. It is already past 4:00 PM, so the before-rush window is closed. ${modeSentence(rule)}`,
        });
      } else if (!low.length) {
        logs.push({
          ruleId: rule.id,
          outcome: 'checked',
          mode: rule.mode,
          text: `OwnerFleet checked ${vehicles.length} car${vehicles.length === 1 ? '' : 's'}. None are under ${rule.batteryBelow}% before 4:00 PM. ${modeSentence(rule)}`,
        });
      } else {
        const names = low.map(vehicleName).join(', ');
        logs.push({
          ruleId: rule.id,
          outcome: 'recommended',
          mode: rule.mode,
          text: `OwnerFleet recommends charging ${names} before 4:00 PM. Battery is under ${rule.batteryBelow}%. ${modeSentence(rule)}`,
        });
        recommendations.push({ ruleId: rule.id, action: 'charge', vehicles: low });
      }
      continue;
    }

    if (rule.id === 'cleaner-after-trips') {
      const due = vehicles.filter((vehicle) => {
        const ops = opsByVehicle[ownerVehicleKey(vehicle)] || {};
        const cleaning = cleaningOverdue({ ...ops, cleanEveryTrips: rule.trips }, now);
        return cleaning.overdue;
      });
      if (!due.length) {
        logs.push({
          ruleId: rule.id,
          outcome: 'checked',
          mode: rule.mode,
          text: `OwnerFleet checked cleaning. No car is past your ${rule.trips}-trip or cleaning-date line. ${modeSentence(rule)}`,
        });
      } else {
        logs.push({
          ruleId: rule.id,
          outcome: 'recommended',
          mode: rule.mode,
          text: `OwnerFleet recommends a cleaner for ${due.map(vehicleName).join(', ')}. ${modeSentence(rule)}`,
        });
        recommendations.push({ ruleId: rule.id, action: 'crew', vehicles: due });
      }
      continue;
    }

    if (rule.id === 'margin-drop') {
      const rows = economics?.rows || [];
      const liveRows = rows.filter((row) => row.grossLive);
      const soft = liveRows.filter((row) => Number.isFinite(row.net) && row.net < rule.dailyNetFloor);
      if (!rows.length) {
        logs.push({
          ruleId: rule.id,
          outcome: 'checked',
          mode: rule.mode,
          text: `OwnerFleet checked today’s margin. No car is on the ledger yet. ${modeSentence(rule)}`,
        });
      } else if (!liveRows.length) {
        logs.push({
          ruleId: rule.id,
          outcome: 'checked',
          mode: rule.mode,
          text: `OwnerFleet checked today’s margin. No live gross yet, so the modeled daily cost was not treated as a drop. ${modeSentence(rule)}`,
        });
      } else if (!soft.length) {
        logs.push({
          ruleId: rule.id,
          outcome: 'checked',
          mode: rule.mode,
          text: `OwnerFleet checked live gross against your ${rule.dailyNetFloor} line. Nothing is under it. Costs stay modeled. ${modeSentence(rule)}`,
        });
      } else {
        logs.push({
          ruleId: rule.id,
          outcome: 'recommended',
          mode: rule.mode,
          text: `OwnerFleet flagged ${soft.map((row) => row.name).join(', ')} under your daily net line. Gross is live Tesla revenue. Costs are your assumptions. ${modeSentence(rule)}`,
        });
        recommendations.push({ ruleId: rule.id, action: 'costs', vehicles: soft.map((row) => row.vehicle) });
      }
      continue;
    }

    if (rule.id === 'weather-pause') {
      if (!weather || !weather.summary) {
        logs.push({
          ruleId: rule.id,
          outcome: 'checked',
          mode: rule.mode,
          text: 'OwnerFleet checked weather and service area. No live weather feed is connected, so it did not pause any car and did not invent a storm.',
        });
      } else if (weather.pause) {
        logs.push({
          ruleId: rule.id,
          outcome: 'recommended',
          mode: rule.mode,
          text: `OwnerFleet recommends keeping cars parked. ${weather.summary} This does not move the car. ${modeSentence(rule)}`,
        });
        recommendations.push({ ruleId: rule.id, action: 'view', vehicles });
      } else {
        logs.push({
          ruleId: rule.id,
          outcome: 'checked',
          mode: rule.mode,
          text: `OwnerFleet checked weather. ${weather.summary} No pause. ${modeSentence(rule)}`,
        });
      }
    }
  }

  return {
    rules,
    logs,
    recommendations,
    signature: logs.map((entry) => `${entry.ruleId}:${entry.outcome}:${entry.text}`).join('|'),
  };
}
