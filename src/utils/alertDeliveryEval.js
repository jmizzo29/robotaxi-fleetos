/**
 * Decide which OwnerFleet email alerts should fire.
 * Uses last-known vehicle state and dated Owner Brief items. Never invents telemetry.
 * Kept free of extensionless frontend imports so the serverless evaluate endpoint can load it.
 */

export const DEFAULT_EXCEPTION_RULES = {
  batteryLowPercent: 20,
  cleanEveryMiles: 200,
  cleanEveryDays: 7,
  staleSyncHours: 12,
  tirePsiMin: 36,
};

const BAR_TO_PSI = 14.5038;
const TIRE_CORNERS = [
  { key: 'fl', label: 'Front left', pressure: 'tpms_pressure_fl', soft: 'tpms_soft_warning_fl', hard: 'tpms_hard_warning_fl' },
  { key: 'fr', label: 'Front right', pressure: 'tpms_pressure_fr', soft: 'tpms_soft_warning_fr', hard: 'tpms_hard_warning_fr' },
  { key: 'rl', label: 'Rear left', pressure: 'tpms_pressure_rl', soft: 'tpms_soft_warning_rl', hard: 'tpms_hard_warning_rl' },
  { key: 'rr', label: 'Rear right', pressure: 'tpms_pressure_rr', soft: 'tpms_soft_warning_rr', hard: 'tpms_hard_warning_rr' },
];

export const DEFAULT_QUIET_HOURS = {
  enabled: false,
  start: '22:00',
  end: '07:00',
};

export const HOME_CITY_REGIONS = {
  austin: { city: 'Austin', state: 'Texas', stateCode: 'TX' },
  dallas: { city: 'Dallas', state: 'Texas', stateCode: 'TX' },
  miami: { city: 'Miami', state: 'Florida', stateCode: 'FL' },
  orlando: { city: 'Orlando', state: 'Florida', stateCode: 'FL' },
  tampa: { city: 'Tampa', state: 'Florida', stateCode: 'FL' },
  phoenix: { city: 'Phoenix', state: 'Arizona', stateCode: 'AZ' },
};

const HOME_CITY_REGION_MAP = new Map(Object.entries(HOME_CITY_REGIONS));

const PLUGGED_IN_STATES = new Set(['charging', 'starting', 'complete', 'stopped', 'nopower']);
const UNPLUGGED_STATES = new Set(['disconnected', 'unplugged']);

function asDate(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? new Date() : value;
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function chargingState(vehicle) {
  return String(
    vehicle?.chargingState
    || vehicle?.charging_state
    || vehicle?.charge_state?.charging_state
    || '',
  ).trim().toLowerCase();
}

function batteryPercent(vehicle) {
  const n = Number(
    vehicle?.battery
    ?? vehicle?.battery_level
    ?? vehicle?.charge_state?.battery_level,
  );
  return Number.isFinite(n) ? n : null;
}

function displayName(vehicle) {
  return vehicle?.display_name || vehicle?.name || vehicle?.vin || 'Tesla';
}

function vinKey(vehicle, index = 0) {
  return String(vehicle?.vin || vehicle?.id || `vehicle-${index}`);
}

function isPluggedIn(vehicle) {
  const state = chargingState(vehicle);
  if (!state) return false;
  if (UNPLUGGED_STATES.has(state)) return false;
  return PLUGGED_IN_STATES.has(state);
}

function isUnplugged(vehicle) {
  const state = chargingState(vehicle);
  if (UNPLUGGED_STATES.has(state)) return true;
  if (!state) return false;
  return !isPluggedIn(vehicle);
}

function isSleepingOrOffline(vehicle) {
  const raw = String(vehicle?.state || vehicle?.status || '').toLowerCase();
  return raw.includes('asleep')
    || raw.includes('sleep')
    || raw.includes('offline')
    || vehicle?.telemetryCached === true
    || vehicle?.telemetrySource === 'cached';
}

function syncedAt(vehicle) {
  return vehicle?.syncedAt || vehicle?.lastSyncedAt || vehicle?.last_synced_at || vehicle?.cachedAt || null;
}

function hoursBetween(later, earlier) {
  return (later.getTime() - earlier.getTime()) / (60 * 60 * 1000);
}

export function parseHourMinute(value, fallback = '00:00') {
  const match = String(value || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  const source = match ? match : String(fallback).match(/^(\d{1,2}):(\d{2})$/);
  const hour = Math.min(23, Math.max(0, Number(source?.[1] || 0)));
  const minute = Math.min(59, Math.max(0, Number(source?.[2] || 0)));
  return { hour, minute, label: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
}

export function localClock(now = new Date(), timeZone) {
  const date = asDate(now);
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || undefined,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const mapped = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return {
      hour: Number(mapped.hour),
      minute: Number(mapped.minute),
    };
  } catch {
    return { hour: date.getHours(), minute: date.getMinutes() };
  }
}

export function localDayStamp(now = new Date(), timeZone) {
  const date = asDate(now);
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function isWithinQuietHours(now = new Date(), quietHours = DEFAULT_QUIET_HOURS, timeZone) {
  if (!quietHours || quietHours.enabled !== true) return false;
  const start = parseHourMinute(quietHours.start, DEFAULT_QUIET_HOURS.start);
  const end = parseHourMinute(quietHours.end, DEFAULT_QUIET_HOURS.end);
  const clock = localClock(now, timeZone);
  const minutes = clock.hour * 60 + clock.minute;
  const startMin = start.hour * 60 + start.minute;
  const endMin = end.hour * 60 + end.minute;
  if (startMin === endMin) return false;
  if (startMin < endMin) return minutes >= startMin && minutes < endMin;
  return minutes >= startMin || minutes < endMin;
}

export function isOvernightWindow(now = new Date(), timeZone) {
  return isWithinQuietHours(
    now,
    {
      enabled: true,
      start: '22:00',
      end: '09:00',
    },
    timeZone,
  );
}

export function homeCityRegion(homeCity) {
  const id = String(homeCity || '').trim().toLowerCase();
  if (!id || id === 'all') return null;
  return HOME_CITY_REGION_MAP.get(id) || null;
}

export function ownerBriefMatchesHome(item, homeCity) {
  const region = homeCityRegion(homeCity);
  if (!region) return false;
  const city = String(item?.city || '').trim();
  if (!city || /^national$/i.test(city)) return false;
  const needle = city.toLowerCase();
  return needle === region.city.toLowerCase()
    || needle === region.state.toLowerCase()
    || city.toUpperCase() === region.stateCode;
}

export function evaluateLowBatteryUnplugged(vehicle, rules = DEFAULT_EXCEPTION_RULES) {
  const threshold = Number(rules.batteryLowPercent) || DEFAULT_EXCEPTION_RULES.batteryLowPercent;
  const battery = batteryPercent(vehicle);
  if (battery == null || battery >= threshold) return null;
  if (isPluggedIn(vehicle)) return null;
  if (!isUnplugged(vehicle)) return null;
  const name = displayName(vehicle);
  return {
    kind: 'battery',
    title: `${name} is at ${battery}% and unplugged`,
    detail: `Battery is under your ${threshold}% line while the car is unplugged. Plug in or sync Tesla before the next trip.`,
  };
}

export function evaluateOfflineOrStale(vehicle, rules = DEFAULT_EXCEPTION_RULES, now = new Date()) {
  const staleHours = Number(rules.staleSyncHours) || DEFAULT_EXCEPTION_RULES.staleSyncHours;
  const threshold = Number(rules.batteryLowPercent) || DEFAULT_EXCEPTION_RULES.batteryLowPercent;
  const name = displayName(vehicle);
  const battery = batteryPercent(vehicle);
  const synced = syncedAt(vehicle) ? asDate(syncedAt(vehicle)) : null;
  const sleeping = isSleepingOrOffline(vehicle);

  if (sleeping && battery != null && battery < threshold) {
    return {
      kind: 'stale',
      title: `${name} is offline with low battery`,
      detail: `Last known battery is ${battery}%. OwnerFleet did not wake the car. Sync Tesla to refresh cached state.`,
    };
  }

  if (!synced || Number.isNaN(synced.getTime())) {
    return {
      kind: 'stale',
      title: `${name} has no recent Tesla sync`,
      detail: 'OwnerFleet has no last-synced timestamp for this car. Sync Tesla to load current state.',
    };
  }

  const ageHours = hoursBetween(asDate(now), synced);
  if (ageHours < staleHours) return null;
  const hours = Math.max(staleHours, Math.round(ageHours));
  return {
    kind: 'stale',
    title: `${name} sync is stale`,
    detail: `Last sync was about ${hours} hour${hours === 1 ? '' : 's'} ago, past your ${staleHours}-hour line.`,
  };
}

function finiteNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function barToPsi(bar) {
  const value = finiteNumber(bar);
  if (value == null || value <= 0) return null;
  if (value > 10) return Math.round(value);
  return Math.round(value * BAR_TO_PSI);
}

function tireReadings(vehicle) {
  const state = vehicle?.vehicle_state && typeof vehicle.vehicle_state === 'object' ? vehicle.vehicle_state : {};
  const stored = vehicle?.tpms && typeof vehicle.tpms === 'object' ? vehicle.tpms : {};
  return TIRE_CORNERS.map((corner) => {
    const storedTire = stored[corner.key] && typeof stored[corner.key] === 'object' ? stored[corner.key] : {};
    const psi = finiteNumber(storedTire.psi) ?? barToPsi(
      storedTire.bar ?? vehicle?.[corner.pressure] ?? state[corner.pressure],
    );
    return {
      label: corner.label,
      psi,
      softWarning: storedTire.softWarning === true || vehicle?.[corner.soft] === true || state[corner.soft] === true,
      hardWarning: storedTire.hardWarning === true || vehicle?.[corner.hard] === true || state[corner.hard] === true,
    };
  });
}

export function evaluateLowTirePressure(vehicle, rules = DEFAULT_EXCEPTION_RULES) {
  const threshold = Number(rules.tirePsiMin) || DEFAULT_EXCEPTION_RULES.tirePsiMin;
  const tires = tireReadings(vehicle).filter((tire) => (
    tire.hardWarning || tire.softWarning || (tire.psi != null && tire.psi < threshold)
  ));
  if (!tires.length) return null;
  const name = displayName(vehicle);
  if (tires.length === 1) {
    const tire = tires[0];
    const psi = tire.psi != null ? ` (${tire.psi} PSI)` : '';
    return {
      kind: 'tires',
      title: `${name}: ${tire.label} tire low${psi}`,
      detail: `${tire.label} is ${tire.psi != null ? `${tire.psi} PSI` : 'reporting a Tesla tire warning'}. Check tire pressure from the last Tesla reading.`,
    };
  }
  const names = tires.map((tire) => `${tire.label}${tire.psi != null ? ` ${tire.psi} PSI` : ''}`).join(', ');
  return {
    kind: 'tires',
    title: `${name} tires low: ${names}`,
    detail: `One or more tires are under ${threshold} PSI or reporting a Tesla warning.`,
  };
}

export function evaluateSoftwareUpdateReady(vehicle) {
  const state = vehicle?.vehicle_state && typeof vehicle.vehicle_state === 'object' ? vehicle.vehicle_state : {};
  const raw = vehicle?.softwareUpdate || vehicle?.software_update || state.software_update || {};
  const status = String(raw.status || vehicle?.softwareUpdateStatus || '').trim().toLowerCase();
  if (status !== 'available' && status !== 'scheduled') return null;
  const name = displayName(vehicle);
  const version = String(raw.version || vehicle?.softwareUpdateVersion || '').trim();
  const versionLabel = version ? ` ${version}` : '';
  return {
    kind: 'software',
    title: status === 'scheduled'
      ? `${name} software update${versionLabel} is scheduled`
      : `${name} software update${versionLabel} is ready`,
    detail: 'Tesla reports a software update. This is a notice, not an urgent fault.',
  };
}

export function evaluateUnpluggedOvernight(vehicle, {
  now = new Date(),
  timeZone,
  index = 0,
} = {}) {
  if (!vehicle) return null;
  if (!isOvernightWindow(now, timeZone)) return null;
  if (isPluggedIn(vehicle)) return null;
  if (!isUnplugged(vehicle)) return null;

  const name = displayName(vehicle);
  return {
    kind: 'overnight',
    title: `${name} is still unplugged overnight`,
    detail: `${name} is unplugged during overnight hours. Plug in if you want it ready in the morning.`,
    vehicleKey: vinKey(vehicle, index),
    vin: vehicle.vin || null,
    vehicleName: name,
  };
}

export function carAlertDedupeKey(hit, day) {
  const vehicleKey = hit?.vehicleKey || hit?.vin || 'vehicle';
  return `car:${vehicleKey}:${hit?.kind || 'exception'}:${day}`;
}

export function briefAlertDedupeKey(item) {
  return `brief:${String(item?.id || '').trim()}`;
}

function normalizeSentKeys(sentKeys) {
  if (sentKeys instanceof Set) return sentKeys;
  if (Array.isArray(sentKeys)) return new Set(sentKeys.map((key) => String(key)));
  if (sentKeys && typeof sentKeys === 'object') {
    return new Set(
      Object.entries(sentKeys)
        .filter(([, value]) => Boolean(value))
        .map(([key]) => key),
    );
  }
  return new Set();
}

export function evaluateAlertDelivery({
  vehicles = [],
  briefItems = [],
  prefs = {},
  rules = DEFAULT_EXCEPTION_RULES,
  homeCity = 'austin',
  now = new Date(),
  timeZone,
  sentKeys = [],
} = {}) {
  const emailEnabled = prefs.emailEnabled === true;
  const carExceptions = prefs.carExceptions !== false;
  const homeCityUpdates = prefs.homeCityUpdates !== false;
  const quietHours = {
    ...DEFAULT_QUIET_HOURS,
    ...(prefs.quietHours && typeof prefs.quietHours === 'object' ? prefs.quietHours : {}),
  };
  const when = asDate(now);
  const day = localDayStamp(when, timeZone);
  const quietHoursActive = isWithinQuietHours(when, quietHours, timeZone);
  const alreadySent = normalizeSentKeys(sentKeys);
  const mergedRules = { ...DEFAULT_EXCEPTION_RULES, ...(rules || {}) };
  const candidates = [];

  if (emailEnabled && carExceptions) {
    const fleet = Array.isArray(vehicles) ? vehicles : [];
    fleet.forEach((vehicle, index) => {
      const key = vinKey(vehicle, index);
      const hits = [
        evaluateLowBatteryUnplugged(vehicle, mergedRules),
        evaluateLowTirePressure(vehicle, mergedRules),
        evaluateOfflineOrStale(vehicle, mergedRules, when),
        evaluateUnpluggedOvernight(vehicle, { now: when, timeZone, index }),
        evaluateSoftwareUpdateReady(vehicle),
      ].filter(Boolean);

      for (const hit of hits) {
        candidates.push({
          type: 'car',
          kind: hit.kind,
          key: carAlertDedupeKey({ ...hit, vehicleKey: hit.vehicleKey || key, vin: vehicle.vin }, day),
          title: hit.title,
          detail: hit.detail,
          vin: vehicle.vin || null,
          vehicleKey: key,
          vehicleName: displayName(vehicle),
        });
      }
    });
  }

  if (emailEnabled && homeCityUpdates) {
    const items = Array.isArray(briefItems) ? briefItems : [];
    for (const item of items) {
      if (!item?.id || !item?.title) continue;
      if (!ownerBriefMatchesHome(item, homeCity)) continue;
      candidates.push({
        type: 'brief',
        kind: 'owner_brief',
        key: briefAlertDedupeKey(item),
        title: item.title,
        detail: item.summary || item.title,
        city: item.city,
        briefId: item.id,
      });
    }
  }

  const alerts = [];
  const suppressed = [];
  const seen = new Set();

  for (const candidate of candidates) {
    if (!candidate.key || seen.has(candidate.key)) continue;
    seen.add(candidate.key);
    if (alreadySent.has(candidate.key)) {
      suppressed.push({ ...candidate, reason: 'duplicate' });
      continue;
    }
    if (quietHoursActive) {
      suppressed.push({ ...candidate, reason: 'quiet_hours' });
      continue;
    }
    alerts.push(candidate);
  }

  return {
    emailEnabled,
    quietHoursActive,
    day,
    homeCity: String(homeCity || ''),
    deliveryEmail: String(prefs.deliveryEmail || '').trim(),
    alerts,
    suppressed,
  };
}
