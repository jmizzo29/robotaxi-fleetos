import { DEFAULT_EXCEPTION_RULES, evaluateAlertDelivery } from '../../src/utils/alertDeliveryEval.js';
import { bundledOwnerBriefItems } from '../_lib/ownerBriefFeed.js';
import {
  checkAlertRateLimit,
  clientIp,
  isResendConfigured,
  resolveAlertSession,
} from '../_lib/alertEmail.js';
import { dispatchEvaluatedAlerts, recordEmailAlertSentKeys } from '../_lib/emailAlertPrefs.js';
import { hasPostgres } from '../_lib/db.js';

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
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'METHOD_NOT_ALLOWED', reason: 'Send a POST request to evaluate alerts.' });
    return;
  }

  const limit = checkAlertRateLimit(`evaluate:${clientIp(req)}`, { limit: 30, windowMs: 10 * 60 * 1000 });
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds));
    res.status(429).json({
      ok: false,
      reason: 'Wait a few minutes before evaluating alerts again.',
      retryAfterSeconds: limit.retryAfterSeconds,
    });
    return;
  }

  const body = readBody(req);
  const evaluation = evaluateAlertDelivery({
    vehicles: Array.isArray(body.vehicles) ? body.vehicles : [],
    briefItems: Array.isArray(body.briefItems) && body.briefItems.length
      ? body.briefItems
      : bundledOwnerBriefItems(),
    prefs: body.prefs && typeof body.prefs === 'object' ? body.prefs : {},
    rules: body.rules && typeof body.rules === 'object'
      ? { ...DEFAULT_EXCEPTION_RULES, ...body.rules }
      : DEFAULT_EXCEPTION_RULES,
    homeCity: body.homeCity || 'austin',
    now: body.now ? new Date(body.now) : new Date(),
    timeZone: body.timeZone || body.timezone,
    sentKeys: body.sentKeys || body.prefs?.sentKeys || [],
    cleaning: body.cleaning && typeof body.cleaning === 'object' ? body.cleaning : {},
  });

  const wantsDispatch = body.dispatch === true;
  if (!wantsDispatch) {
    res.status(200).json({
      ok: true,
      configured: isResendConfigured(),
      dispatched: 0,
      ...evaluation,
    });
    return;
  }

  let session;
  try {
    session = await resolveAlertSession(req, res);
  } catch {
    session = null;
  }

  if (!session?.userId) {
    res.status(401).json({
      ok: false,
      configured: isResendConfigured(),
      dispatched: 0,
      reason: 'Sign in to send email alerts.',
      ...evaluation,
    });
    return;
  }

  const delivery = await dispatchEvaluatedAlerts({
    evaluation,
    to: evaluation.deliveryEmail || body.prefs?.deliveryEmail,
  });

  const sentKeys = (delivery.results || []).filter((result) => result.ok).map((result) => result.key);
  if (sentKeys.length && hasPostgres()) {
    await recordEmailAlertSentKeys(session.userId, sentKeys).catch(() => {});
  }

  res.status(200).json({
    ok: delivery.configured !== false || evaluation.alerts.length === 0,
    configured: delivery.configured,
    dispatched: delivery.dispatched,
    reason: delivery.reason || null,
    sentKeys,
    ...evaluation,
  });
}
