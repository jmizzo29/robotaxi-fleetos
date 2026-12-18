/**
 * Owner-entered costs, cleaning, downtime, and automation settings.
 * Same pattern as other owner inputs (localStorage + a window event).
 * Tesla tokens are never stored here.
 */
import { DEFAULT_AUTOMATIONS, sanitizeAutomations } from '../utils/agentAutomations';
import { sanitizeOwnerCosts } from '../utils/ownerEconomics';

export const OWNER_OPS_KEY = 'roboagent_owner_ops_v1';
export const OWNER_OPS_EVENT = 'roboagent-owner-ops';

export function defaultOwnerOps() {
  return {
    costs: sanitizeOwnerCosts(),
    vehicles: {},
    automations: sanitizeAutomations(DEFAULT_AUTOMATIONS),
    activity: [],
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
