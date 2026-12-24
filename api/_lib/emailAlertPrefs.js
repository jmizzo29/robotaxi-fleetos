import { DEFAULT_EXCEPTION_RULES, evaluateAlertDelivery } from '../../src/utils/alertDeliveryEval.js';
import { bundledOwnerBriefItems } from './ownerBriefFeed.js';
import { ensureFleetSchema, hasPostgres, query } from './db.js';
import {
  EMAIL_NOT_CONFIGURED_REASON,
  buildOwnerAlertEmail,
  isResendConfigured,
  isValidAlertEmail,
  sendResendEmail,
} from './alertEmail.js';
import { loadStoredFleetVehicles } from './ownerAlertNotify.js';

function parsePrefs(value) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

export async function getEmailAlertPref(userId) {
  if (!hasPostgres() || !userId) return null;
  await ensureFleetSchema();
  const { rows } = await query(
    `select prefs, home_city, timezone, rules, sent_keys, updated_at
     from fleetos_email_alert_prefs
     where user_id = $1`,
    [userId],
  );
  if (!rows[0]) return null;
  return {
    prefs: parsePrefs(rows[0].prefs),
    homeCity: rows[0].home_city || 'austin',
    timezone: rows[0].timezone || null,
    rules: parsePrefs(rows[0].rules),
    sentKeys: Array.isArray(rows[0].sent_keys) ? rows[0].sent_keys : parsePrefs(rows[0].sent_keys) || [],
    updatedAt: rows[0].updated_at,
  };
}

export async function setEmailAlertPref(userId, {
  prefs = {},
  homeCity = 'austin',
  timezone = null,
  rules = DEFAULT_EXCEPTION_RULES,
  sentKeys,
} = {}) {
  if (!hasPostgres() || !userId) return null;
  await ensureFleetSchema();
  const current = await getEmailAlertPref(userId);
  const nextSent = Array.isArray(sentKeys) ? sentKeys : (current?.sentKeys || []);
  const { rows } = await query(
    `insert into fleetos_email_alert_prefs (user_id, prefs, home_city, timezone, rules, sent_keys, updated_at)
     values ($1, $2::jsonb, $3, $4, $5::jsonb, $6::jsonb, now())
     on conflict (user_id) do update set
       prefs = excluded.prefs,
       home_city = excluded.home_city,
       timezone = excluded.timezone,
       rules = excluded.rules,
       sent_keys = excluded.sent_keys,
       updated_at = now()
     returning prefs, home_city, timezone, rules, sent_keys, updated_at`,
    [
      userId,
      JSON.stringify(prefs || {}),
      String(homeCity || 'austin').slice(0, 40),
      timezone ? String(timezone).slice(0, 80) : null,
      JSON.stringify(rules || DEFAULT_EXCEPTION_RULES),
      JSON.stringify(nextSent.slice(-200)),
    ],
  );
  return {
    prefs: parsePrefs(rows[0].prefs),
    homeCity: rows[0].home_city,
    timezone: rows[0].timezone,
    rules: parsePrefs(rows[0].rules),
    sentKeys: Array.isArray(rows[0].sent_keys) ? rows[0].sent_keys : [],
    updatedAt: rows[0].updated_at,
  };
}

export async function recordEmailAlertSentKeys(userId, keys = []) {
  const current = await getEmailAlertPref(userId);
  if (!current) return null;
  const merged = [...(current.sentKeys || []), ...keys];
  return setEmailAlertPref(userId, {
    ...current,
    sentKeys: merged,
  });
}

export async function dispatchEvaluatedAlerts({
  evaluation,
  to,
  fetchImpl = fetch,
} = {}) {
  if (!evaluation?.alerts?.length) {
    return { dispatched: 0, results: [], configured: isResendConfigured() };
  }
  if (!isResendConfigured()) {
    return {
      dispatched: 0,
      configured: false,
      reason: EMAIL_NOT_CONFIGURED_REASON,
      results: [],
    };
  }
  if (!isValidAlertEmail(to)) {
    return {
      dispatched: 0,
      configured: true,
      reason: 'Enter a valid delivery email before sending alerts.',
      results: [],
    };
  }

  const results = [];
  let dispatched = 0;
  for (const alert of evaluation.alerts) {
    const email = buildOwnerAlertEmail(alert);
    const sent = await sendResendEmail({
      to,
      ...email,
      fetchImpl,
    });
    results.push({ key: alert.key, ...sent });
    if (sent.ok) dispatched += 1;
  }
  return { dispatched, configured: true, results };
}

export async function notifyEmailAlertsForUser(userId, fleetId, { fetchImpl = fetch, now = new Date() } = {}) {
  if (!hasPostgres() || !userId) return { sent: 0, skipped: 'unavailable' };
  const stored = await getEmailAlertPref(userId);
  if (!stored?.prefs?.emailEnabled) return { sent: 0, skipped: 'disabled' };

  const vehicles = fleetId ? await loadStoredFleetVehicles(fleetId) : [];
  const evaluation = evaluateAlertDelivery({
    vehicles,
    briefItems: bundledOwnerBriefItems(),
    prefs: stored.prefs,
    rules: { ...DEFAULT_EXCEPTION_RULES, ...(stored.rules || {}) },
    homeCity: stored.homeCity,
    now,
    timeZone: stored.timezone,
    sentKeys: stored.sentKeys,
  });

  if (!evaluation.alerts.length) {
    return { sent: 0, skipped: evaluation.quietHoursActive ? 'quiet_hours' : 'none', evaluation };
  }

  const delivery = await dispatchEvaluatedAlerts({
    evaluation,
    to: stored.prefs.deliveryEmail,
    fetchImpl,
  });

  const sentKeys = delivery.results.filter((result) => result.ok).map((result) => result.key);
  if (sentKeys.length) {
    await recordEmailAlertSentKeys(userId, sentKeys);
  }

  return {
    sent: delivery.dispatched,
    configured: delivery.configured,
    reason: delivery.reason || null,
    evaluation,
  };
}

export async function notifyAllEnabledEmailAlerts(options = {}) {
  if (!hasPostgres()) return { sent: 0, users: 0 };
  await ensureFleetSchema();
  const { rows } = await query(`
    select prefs.user_id, fleet.id as fleet_id
    from fleetos_email_alert_prefs prefs
    left join fleetos_fleets fleet on fleet.owner_user_id = prefs.user_id
    where coalesce((prefs.prefs->>'emailEnabled')::boolean, false) = true
  `);

  let sent = 0;
  for (const row of rows) {
    const result = await notifyEmailAlertsForUser(row.user_id, row.fleet_id, options);
    sent += Number(result.sent || 0);
  }
  return { sent, users: rows.length, configured: isResendConfigured() };
}
