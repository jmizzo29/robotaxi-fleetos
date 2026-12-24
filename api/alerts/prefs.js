import { DEFAULT_EXCEPTION_RULES } from '../../src/services/ownerExceptionRulesStore.js';
import { hasPostgres } from '../_lib/db.js';
import { resolveAlertSession } from '../_lib/alertEmail.js';
import { getEmailAlertPref, setEmailAlertPref } from '../_lib/emailAlertPrefs.js';

function readBody(req) {
  if (!req?.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'PATCH') {
    res.setHeader('Allow', 'GET, PATCH');
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  if (!hasPostgres()) {
    res.status(503).json({
      error: 'DATABASE_REQUIRED',
      message: 'Postgres is required to store email alert preferences on the server.',
    });
    return;
  }

  let session;
  try {
    session = await resolveAlertSession(req, res);
  } catch (error) {
    res.status(error.status || 500).json({
      error: 'AUTH_UNAVAILABLE',
      message: 'OwnerFleet could not check your sign-in session.',
    });
    return;
  }

  if (!session?.userId) {
    res.status(401).json({
      error: 'LOGIN_REQUIRED',
      message: 'Sign in to save email alert preferences.',
    });
    return;
  }

  try {
    if (req.method === 'PATCH') {
      const body = readBody(req);
      const stored = await setEmailAlertPref(session.userId, {
        prefs: body.prefs && typeof body.prefs === 'object' ? body.prefs : {},
        homeCity: body.homeCity || 'austin',
        timezone: body.timeZone || body.timezone || null,
        rules: body.rules && typeof body.rules === 'object'
          ? { ...DEFAULT_EXCEPTION_RULES, ...body.rules }
          : DEFAULT_EXCEPTION_RULES,
        sentKeys: Array.isArray(body.sentKeys) ? body.sentKeys : undefined,
      });
      res.status(200).json({ ok: true, stored: true, ...stored });
      return;
    }

    const stored = await getEmailAlertPref(session.userId);
    res.status(200).json({
      ok: true,
      stored: Boolean(stored),
      prefs: stored?.prefs || null,
      homeCity: stored?.homeCity || null,
      timezone: stored?.timezone || null,
      rules: stored?.rules || null,
      sentKeys: stored?.sentKeys || [],
    });
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.code || 'EMAIL_ALERT_PREFS_UNAVAILABLE',
      message: error.message,
    });
  }
}
