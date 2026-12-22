/**
 * Owner-entered costs, cleaning, downtime, and automation settings.
 * Same pattern as other owner inputs (localStorage + a window event).
 * Tesla tokens are never stored here.
 */
import { DEFAULT_AUTOMATIONS, sanitizeAutomations } from '../utils/agentAutomations';
import { sanitizeOwnerCosts } from '../utils/ownerEconomics';
import { DEFAULT_UNIT_ECONOMICS, sanitizeUnitEconomics } from '../utils/unitEconomics';
import { MARKET_CITIES } from '../data/robotaxiMarkets';

export const OWNER_OPS_KEY = 'roboagent_owner_ops_v1';
export const OWNER_OPS_EVENT = 'roboagent-owner-ops';

const CITY_IDS = new Set(MARKET_CITIES.map((city) => city.id));

export function sanitizeHomeCity(value) {
  const id = String(value || '').toLowerCase();
  if (id === 'all') return 'all';
  return CITY_IDS.has(id) ? id : 'austin';
}

export function sanitizeOwnerSpots(input = []) {
  if (!Array.isArray(input)) return [];
  return input
    .map((spot, index) => {
      const latitude = Number(spot?.latitude);
      const longitude = Number(spot?.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
      const kind = ['cleaning', 'charging', 'staging'].includes(spot?.kind) ? spot.kind : 'staging';
      return {
        id: String(spot.id || `spot-${index + 1}`),
        name: String(spot.name || 'My spot').slice(0, 60),
        kind,
        cityId: sanitizeHomeCity(spot.cityId === 'all' ? 'austin' : spot.cityId),
        latitude,
        longitude,
      };
    })
    .filter(Boolean)
    .slice(0, 20);
}

export function defaultOwnerOps() {
  return {
    costs: sanitizeOwnerCosts(),
    vehicles: {},
    automations: sanitizeAutomations(DEFAULT_AUTOMATIONS),
    activity: [],
    homeCity: 'austin',
    homeCityManual: false,
    spots: [],
    unitEconomics: sanitizeUnitEconomics(DEFAULT_UNIT_ECONOMICS),
  };
}

function mergeVehicles(current = {}, patch = {}) {
  const next = { ...current };
  for (const [id, value] of Object.entries(patch || {})) {
    if (!value || typeof value !== 'object') continue;
    next[id] = { ...(current[id] || {}), ...value };
  }
  return next;
}

export function normalizeOwnerOps(input) {
  const base = defaultOwnerOps();
  if (!input || typeof input !== 'object') return base;
  const activity = Array.isArray(input.activity) ? input.activity.filter((entry) => entry?.text).slice(0, 40) : [];
  return {
    costs: sanitizeOwnerCosts({ ...base.costs, ...(input.costs || {}) }),
    vehicles: mergeVehicles({}, input.vehicles || {}),
    automations: sanitizeAutomations(input.automations),
    activity,
    homeCity: sanitizeHomeCity(input.homeCity || base.homeCity),
    // Older builds stored austin as a silent default. Only an explicit picker
    // choice sets this flag, so auto-detect can still replace that leftover.
    homeCityManual: input.homeCityManual === true,
    spots: sanitizeOwnerSpots(input.spots),
    unitEconomics: sanitizeUnitEconomics({ ...base.unitEconomics, ...(input.unitEconomics || {}) }),
  };
}

export function readOwnerOps() {
  if (typeof window === 'undefined') return defaultOwnerOps();
  try {
    return normalizeOwnerOps(JSON.parse(window.localStorage.getItem(OWNER_OPS_KEY) || 'null'));
  } catch {
    return defaultOwnerOps();
  }
}

function writeOwnerOps(next) {
  const normalized = normalizeOwnerOps(next);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(OWNER_OPS_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new Event(OWNER_OPS_EVENT));
  }
  return normalized;
}

export function patchOwnerOps(partial = {}) {
  const current = readOwnerOps();
  return writeOwnerOps({
    costs: partial.costs ? { ...current.costs, ...partial.costs } : current.costs,
    vehicles: partial.vehicles ? mergeVehicles(current.vehicles, partial.vehicles) : current.vehicles,
    automations: partial.automations || current.automations,
    activity: partial.activity || current.activity,
    homeCity: partial.homeCity || current.homeCity,
    homeCityManual: partial.homeCityManual !== undefined ? partial.homeCityManual === true : current.homeCityManual,
    spots: partial.spots !== undefined ? partial.spots : current.spots,
    unitEconomics: partial.unitEconomics ? { ...current.unitEconomics, ...partial.unitEconomics } : current.unitEconomics,
  });
}

export function selectHomeCity(homeCity) {
  return patchOwnerOps({
    homeCity: sanitizeHomeCity(homeCity),
    homeCityManual: true,
  });
}

export function applyDetectedHomeCity(homeCity) {
  const current = readOwnerOps();
  if (current.homeCityManual) return current;
  const nextCity = sanitizeHomeCity(homeCity);
  if (nextCity === 'all') return current;
  if (current.homeCity === nextCity && current.homeCityManual === false) {
    return current;
  }
  return patchOwnerOps({
    homeCity: nextCity,
    homeCityManual: false,
  });
}

export function appendOwnerActivity(entries = []) {
  const current = readOwnerOps();
  const day = new Date().toISOString().slice(0, 10);
  const seen = new Set(current.activity.map((item) => `${item.day}|${item.text}`));
  const additions = entries
    .filter((entry) => entry?.text && !seen.has(`${day}|${entry.text}`))
    .map((entry) => ({
      id: `act-${day}-${Math.random().toString(16).slice(2, 8)}`,
      day,
      at: new Date().toISOString(),
      ruleId: entry.ruleId || null,
      outcome: entry.outcome || 'checked',
      mode: entry.mode || 'preview',
      text: entry.text,
    }));
  if (!additions.length) return current;
  return patchOwnerOps({ activity: [...additions, ...current.activity].slice(0, 40) });
}
