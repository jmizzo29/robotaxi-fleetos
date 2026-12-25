/**
 * Owner exception alert rules, cleaning logs, and same-day dismissals.
 * Stored in localStorage and keyed per signed-in user. Tesla tokens never live here.
 */

export const OWNER_EXCEPTION_RULES_KEY = 'ownerfleet_exception_rules_v1';
export const OWNER_EXCEPTION_RULES_EVENT = 'ownerfleet-exception-rules';

export const DEFAULT_EXCEPTION_RULES = {
  batteryLowPercent: 20,
  cleanEveryMiles: 200,
  cleanEveryDays: 7,
  staleSyncHours: 12,
  tirePsiMin: 36,
};

export const BATTERY_THRESHOLD_OPTIONS = [15, 20, 30];
export const TIRE_PSI_THRESHOLD_OPTIONS = [32, 34, 36, 38];

function ownerScope(userId) {
  const id = String(userId || '').trim();
  return id || 'local';
}

export function exceptionRulesStorageKey(userId) {
  return `${OWNER_EXCEPTION_RULES_KEY}:${ownerScope(userId)}`;
}

function clampChoice(value, allowed, fallback) {
  const n = Number(value);
  return allowed.includes(n) ? n : fallback;
}

function sanitizeCleaningLog(input = {}) {
  if (!input || typeof input !== 'object') return {};
  const next = {};
  for (const [key, value] of Object.entries(input)) {
    if (!key || !value || typeof value !== 'object') continue;
    const odometer = Number(value.odometer);
    next[key] = {
      cleanedAt: value.cleanedAt ? String(value.cleanedAt) : null,
      odometer: Number.isFinite(odometer) ? odometer : null,
    };
  }
  return next;
}

function sanitizeDismissals(input = {}) {
  if (!input || typeof input !== 'object') return {};
  const next = {};
  for (const [key, value] of Object.entries(input)) {
    if (!key || !value) continue;
    next[key] = String(value);
  }
  return next;
}

export function defaultExceptionRulesState() {
  return {
    rules: { ...DEFAULT_EXCEPTION_RULES },
    cleaning: {},
    dismissed: {},
  };
}

export function normalizeExceptionRulesState(input) {
  const base = defaultExceptionRulesState();
  if (!input || typeof input !== 'object') return base;
  const rules = input.rules && typeof input.rules === 'object' ? input.rules : input;
  return {
    rules: {
      batteryLowPercent: clampChoice(
        rules.batteryLowPercent,
        BATTERY_THRESHOLD_OPTIONS,
        DEFAULT_EXCEPTION_RULES.batteryLowPercent,
      ),
      cleanEveryMiles: Number(rules.cleanEveryMiles) > 0
        ? Number(rules.cleanEveryMiles)
        : DEFAULT_EXCEPTION_RULES.cleanEveryMiles,
      cleanEveryDays: Number(rules.cleanEveryDays) > 0
        ? Number(rules.cleanEveryDays)
        : DEFAULT_EXCEPTION_RULES.cleanEveryDays,
      staleSyncHours: Number(rules.staleSyncHours) > 0
        ? Number(rules.staleSyncHours)
        : DEFAULT_EXCEPTION_RULES.staleSyncHours,
      tirePsiMin: clampChoice(
        rules.tirePsiMin,
        TIRE_PSI_THRESHOLD_OPTIONS,
        DEFAULT_EXCEPTION_RULES.tirePsiMin,
      ),
    },
    cleaning: sanitizeCleaningLog(input.cleaning),
    dismissed: sanitizeDismissals(input.dismissed),
  };
}

export function readExceptionRulesState(userId) {
  if (typeof window === 'undefined') return defaultExceptionRulesState();
  try {
    const raw = window.localStorage.getItem(exceptionRulesStorageKey(userId));
    return normalizeExceptionRulesState(raw ? JSON.parse(raw) : null);
  } catch {
    return defaultExceptionRulesState();
  }
}

function writeExceptionRulesState(userId, next) {
  const normalized = normalizeExceptionRulesState(next);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(exceptionRulesStorageKey(userId), JSON.stringify(normalized));
    window.dispatchEvent(new CustomEvent(OWNER_EXCEPTION_RULES_EVENT, { detail: { userId: ownerScope(userId) } }));
  }
  return normalized;
}

export function patchExceptionRules(userId, partial = {}) {
  const current = readExceptionRulesState(userId);
  return writeExceptionRulesState(userId, {
    rules: partial.rules ? { ...current.rules, ...partial.rules } : current.rules,
    cleaning: partial.cleaning ? { ...current.cleaning, ...partial.cleaning } : current.cleaning,
    dismissed: partial.dismissed ? { ...current.dismissed, ...partial.dismissed } : current.dismissed,
  });
}

export function recordVehicleCleaned(userId, vehicleKey, { odometer = null, cleanedAt = new Date().toISOString() } = {}) {
  if (!vehicleKey) return readExceptionRulesState(userId);
  const miles = Number(odometer);
  return patchExceptionRules(userId, {
    cleaning: {
      [vehicleKey]: {
        cleanedAt,
        odometer: Number.isFinite(miles) ? miles : null,
      },
    },
  });
}

export function dismissExceptionForToday(userId, alertId, day = new Date().toISOString().slice(0, 10)) {
  if (!alertId) return readExceptionRulesState(userId);
  return patchExceptionRules(userId, {
    dismissed: { [alertId]: day },
  });
}

export function isDismissedToday(dismissed = {}, alertId, day = new Date().toISOString().slice(0, 10)) {
  return Boolean(alertId) && dismissed?.[alertId] === day;
}
