import { getSession } from './auth.js';
import { getVerifiedClerkSession, isClerkAuthConfigured } from './clerkAuth.js';
import { hasPostgres } from './db.js';

export const DEFAULT_ALERTS_FROM_EMAIL = 'OwnerFleet Alerts <alerts@ownerfleet.com>';
export const EMAIL_NOT_CONFIGURED_REASON = 'Email delivery is not configured on this server yet.';

const TEST_RATE_LIMIT = {
  limit: 5,
  windowMs: 10 * 60 * 1000,
};

const rateBuckets = new Map();

export function alertsFromEmail() {
  return String(process.env.ALERTS_FROM_EMAIL || DEFAULT_ALERTS_FROM_EMAIL).trim() || DEFAULT_ALERTS_FROM_EMAIL;
}

export function isResendConfigured() {
  return Boolean(String(process.env.RESEND_API_KEY || '').trim());
}

export function isValidAlertEmail(value) {
  const email = String(value || '').trim();
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function normalizeAlertEmail(value) {
  return String(value || '').trim().toLowerCase();
}

export function clientIp(req) {
  const forwarded = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || String(req?.headers?.['x-real-ip'] || req?.socket?.remoteAddress || 'unknown');
}

export function resetAlertRateLimits() {
  rateBuckets.clear();
}

export function checkAlertRateLimit(key, {
  limit = TEST_RATE_LIMIT.limit,
  windowMs = TEST_RATE_LIMIT.windowMs,
  now = Date.now(),
} = {}) {
  const bucketKey = String(key || 'unknown');
  const current = rateBuckets.get(bucketKey) || [];
  const recent = current.filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000));
    rateBuckets.set(bucketKey, recent);
    return { allowed: false, retryAfterSeconds };
  }
  recent.push(now);
  rateBuckets.set(bucketKey, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function resolveAlertSession(req, res) {
  if (isClerkAuthConfigured() && hasPostgres()) {
    try {
      const clerkSession = await getVerifiedClerkSession(req);
      if (clerkSession) return clerkSession;
    } catch (error) {
      if (error?.status && error.status !== 401) throw error;
    }
  }

  if (!hasPostgres()) return null;

  try {
    return await getSession(req, res, { create: false });
  } catch {
    return null;
  }
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildTestAlertEmail({ sentAt = new Date() } = {}) {
  const stamp = sentAt.toISOString();
  const subject = 'OwnerFleet test alert';
  const text = [
    'This is a test alert from OwnerFleet.',
    '',
    'If this reached your inbox, email alerts can notify you when a car needs attention or when Owner Brief posts an update for your Home City or state.',
    '',
    `Sent at ${stamp}.`,
    '',
    'OwnerFleet does not send text messages. Email is the live alert channel.',
  ].join('\n');
  const html = `
    <p>This is a test alert from OwnerFleet.</p>
    <p>If this reached your inbox, email alerts can notify you when a car needs attention or when Owner Brief posts an update for your Home City or state.</p>
    <p>Sent at ${escapeHtml(stamp)}.</p>
    <p>OwnerFleet does not send text messages. Email is the live alert channel.</p>
  `.trim();
  return { subject, text, html };
}

export function buildOwnerAlertEmail(alert = {}) {
  const title = String(alert.title || 'OwnerFleet alert').trim();
  const detail = String(alert.detail || '').trim();
  const subject = `OwnerFleet: ${title}`.slice(0, 180);
  const text = [
    title,
    '',
    detail,
    '',
    'Open OwnerFleet when you can. This email was sent because you turned on email alerts.',
  ].join('\n');
  const html = `
    <p><strong>${escapeHtml(title)}</strong></p>
    <p>${escapeHtml(detail)}</p>
    <p>Open OwnerFleet when you can. This email was sent because you turned on email alerts.</p>
  `.trim();
  return { subject, text, html };
}

export async function sendResendEmail({
  to,
  subject,
  text,
  html,
  fetchImpl = fetch,
} = {}) {
  const apiKey = String(process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      configured: false,
      reason: EMAIL_NOT_CONFIGURED_REASON,
    };
  }

  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: alertsFromEmail(),
      to: [to],
      subject,
      text,
      html,
    }),
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  if (!response.ok) {
    return {
      ok: false,
      configured: true,
      reason: payload?.message || 'The email service did not accept this alert.',
      status: response.status,
    };
  }

  return {
    ok: true,
    configured: true,
    id: payload?.id || null,
  };
}
