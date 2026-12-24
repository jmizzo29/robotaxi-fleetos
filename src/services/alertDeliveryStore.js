/**
 * Email alert delivery preferences.
 * Stored in localStorage and keyed per signed-in user so signed-out preview still works.
 * Tesla tokens never live here.
 */

export const ALERT_DELIVERY_KEY = 'ownerfleet_alert_delivery_v1';
export const ALERT_DELIVERY_EVENT = 'ownerfleet-alert-delivery';

export const DEFAULT_ALERT_DELIVERY_PREFS = {
  emailEnabled: false,
  deliveryEmail: '',
  carExceptions: true,
  homeCityUpdates: true,
  quietHours: {
    enabled: false,
    start: '22:00',
    end: '07:00',
  },
  sentKeys: [],
};

function ownerScope(userId) {
  const id = String(userId || '').trim();
  return id || 'local';
}

export function alertDeliveryStorageKey(userId) {
  return `${ALERT_DELIVERY_KEY}:${ownerScope(userId)}`;
}

export function isValidDeliveryEmail(value) {
  const email = String(value || '').trim();
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeHourMinute(value, fallback) {
  const match = String(value || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return fallback;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return fallback;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function sanitizeSentKeys(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const next = [];
  for (const key of input) {
    const value = String(key || '').trim().slice(0, 180);
    if (!value || seen.has(value)) continue;
    seen.add(value);
    next.push(value);
  }
  return next.slice(-200);
}

export function defaultAlertDeliveryState() {
  return {
    ...DEFAULT_ALERT_DELIVERY_PREFS,
    quietHours: { ...DEFAULT_ALERT_DELIVERY_PREFS.quietHours },
    sentKeys: [],
  };
}

export function normalizeAlertDeliveryState(input) {
  const base = defaultAlertDeliveryState();
  if (!input || typeof input !== 'object') return base;
  const quiet = input.quietHours && typeof input.quietHours === 'object' ? input.quietHours : {};
  const email = String(input.deliveryEmail || '').trim().slice(0, 254);
  return {
    emailEnabled: input.emailEnabled === true,
    deliveryEmail: email,
    carExceptions: input.carExceptions !== false,
    homeCityUpdates: input.homeCityUpdates !== false,
    quietHours: {
      enabled: quiet.enabled === true,
      start: sanitizeHourMinute(quiet.start, base.quietHours.start),
      end: sanitizeHourMinute(quiet.end, base.quietHours.end),
    },
    sentKeys: sanitizeSentKeys(input.sentKeys),
  };
}

export function readAlertDeliveryState(userId) {
  if (typeof window === 'undefined') return defaultAlertDeliveryState();
  try {
    const raw = window.localStorage.getItem(alertDeliveryStorageKey(userId));
    return normalizeAlertDeliveryState(raw ? JSON.parse(raw) : null);
  } catch {
    return defaultAlertDeliveryState();
  }
}

function writeAlertDeliveryState(userId, next) {
  const normalized = normalizeAlertDeliveryState(next);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(alertDeliveryStorageKey(userId), JSON.stringify(normalized));
      window.dispatchEvent(new CustomEvent(ALERT_DELIVERY_EVENT, { detail: { userId: ownerScope(userId) } }));
    } catch {
      // Safari private mode and quota errors should not break preview.
    }
  }
  return normalized;
}

export function patchAlertDeliveryState(userId, partial = {}) {
  const current = readAlertDeliveryState(userId);
  return writeAlertDeliveryState(userId, {
    ...current,
    ...partial,
    quietHours: partial.quietHours
      ? { ...current.quietHours, ...partial.quietHours }
      : current.quietHours,
    sentKeys: partial.sentKeys !== undefined ? partial.sentKeys : current.sentKeys,
  });
}

export function recordAlertDeliverySent(userId, keys = []) {
  const current = readAlertDeliveryState(userId);
  return patchAlertDeliveryState(userId, {
    sentKeys: [...current.sentKeys, ...keys],
  });
}

export function clerkUserEmail(user) {
  return String(
    user?.primaryEmailAddress?.emailAddress
    || user?.emailAddresses?.[0]?.emailAddress
    || user?.email
    || '',
  ).trim();
}
