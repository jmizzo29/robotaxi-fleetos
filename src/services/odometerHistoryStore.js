/**
 * Last-known Tesla odometer readings used to derive monthly miles.
 * Never invents miles when Tesla has not reported an odometer.
 */

export const ODOMETER_HISTORY_KEY = 'ownerfleet_odometer_history_v1';
export const ODOMETER_HISTORY_EVENT = 'ownerfleet-odometer-history';

function finiteMiles(value) {
  const miles = Number(value);
  return Number.isFinite(miles) && miles >= 0 ? Math.round(miles) : null;
}

export function defaultOdometerHistory() {
  return { readings: {} };
}

export function normalizeOdometerHistory(input) {
  const base = defaultOdometerHistory();
  if (!input || typeof input !== 'object' || !input.readings || typeof input.readings !== 'object') {
    return base;
  }
  const readings = {};
  for (const [vin, list] of Object.entries(input.readings)) {
    if (!vin || !Array.isArray(list)) continue;
    readings[String(vin).slice(0, 32)] = list
      .map((entry) => {
        const miles = finiteMiles(entry?.miles);
        const at = entry?.at ? String(entry.at) : null;
        if (miles == null || !at) return null;
        return { miles, at };
      })
      .filter(Boolean)
      .slice(-60);
  }
  return { readings };
}

export function readOdometerHistory() {
  if (typeof window === 'undefined') return defaultOdometerHistory();
  try {
    return normalizeOdometerHistory(JSON.parse(window.localStorage.getItem(ODOMETER_HISTORY_KEY) || 'null'));
  } catch {
    return defaultOdometerHistory();
  }
}

function writeOdometerHistory(next) {
  const normalized = normalizeOdometerHistory(next);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ODOMETER_HISTORY_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new Event(ODOMETER_HISTORY_EVENT));
  }
  return normalized;
}

export function recordOdometerReading(vin, miles, at = new Date().toISOString()) {
  const key = String(vin || '').trim();
  const rounded = finiteMiles(miles);
  if (!key || rounded == null) return readOdometerHistory();
  const current = readOdometerHistory();
  const list = current.readings[key] ? [...current.readings[key]] : [];
  const last = list[list.length - 1];
  if (last && last.miles === rounded && String(last.at).slice(0, 10) === String(at).slice(0, 10)) {
    return current;
  }
  list.push({ miles: rounded, at: String(at) });
  return writeOdometerHistory({
    readings: {
      ...current.readings,
      [key]: list,
    },
  });
}

export function recordFleetOdometers(vehicles = [], at = new Date().toISOString()) {
  let state = readOdometerHistory();
  for (const vehicle of Array.isArray(vehicles) ? vehicles : []) {
    const vin = vehicle?.vin || vehicle?.id;
    const miles = vehicle?.odometer ?? vehicle?.odometerMiles ?? vehicle?.vehicle_state?.odometer;
    if (!vin || miles == null) continue;
    state = recordOdometerReading(vin, miles, vehicle.syncedAt || at);
  }
  return state;
}

export function monthlyMilesFromHistory(vin, {
  monthKey,
  history = readOdometerHistory(),
} = {}) {
  const key = String(vin || '').trim();
  const month = String(monthKey || '').slice(0, 7);
  if (!key || !/^\d{4}-\d{2}$/.test(month)) return null;
  const list = (history.readings?.[key] || [])
    .slice()
    .sort((a, b) => String(a.at).localeCompare(String(b.at)));
  if (list.length < 2) return null;

  const inMonth = list.filter((entry) => String(entry.at).slice(0, 7) === month);
  const before = list.filter((entry) => String(entry.at).slice(0, 7) < month);
  const start = before[before.length - 1] || inMonth[0];
  const end = inMonth[inMonth.length - 1] || list[list.length - 1];
  if (!start || !end) return null;
  const delta = end.miles - start.miles;
  return delta > 0 ? delta : null;
}

export function fleetMonthlyMilesFromHistory(vehicles = [], options = {}) {
  const vins = (Array.isArray(vehicles) ? vehicles : [])
    .map((vehicle) => vehicle?.vin || vehicle?.id)
    .filter(Boolean);
  if (!vins.length) return null;
  let total = 0;
  let any = false;
  for (const vin of vins) {
    const miles = monthlyMilesFromHistory(vin, options);
    if (miles == null) continue;
    total += miles;
    any = true;
  }
  return any ? total : null;
}
