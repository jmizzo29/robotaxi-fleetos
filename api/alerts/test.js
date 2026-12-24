import {
  EMAIL_NOT_CONFIGURED_REASON,
  buildTestAlertEmail,
  checkAlertRateLimit,
  clientIp,
  isResendConfigured,
  isValidAlertEmail,
  normalizeAlertEmail,
  resolveAlertSession,
  sendResendEmail,
} from '../_lib/alertEmail.js';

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
    res.status(405).json({ ok: false, error: 'METHOD_NOT_ALLOWED', reason: 'Send a POST request to test email alerts.' });
    return;
  }

  const body = readBody(req);
  const email = normalizeAlertEmail(body.email);
  if (!isValidAlertEmail(email)) {
    res.status(400).json({
      ok: false,
      configured: isResendConfigured(),
      reason: 'Enter a valid email address.',
    });
    return;
  }

  const ipLimit = checkAlertRateLimit(`test-ip:${clientIp(req)}`);
  const emailLimit = checkAlertRateLimit(`test-email:${email}`);
  if (!ipLimit.allowed || !emailLimit.allowed) {
    const retryAfterSeconds = Math.max(ipLimit.retryAfterSeconds, emailLimit.retryAfterSeconds);
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.status(429).json({
      ok: false,
      configured: isResendConfigured(),
      reason: 'Wait a few minutes before sending another test alert.',
      retryAfterSeconds,
    });
    return;
  }

  if (!isResendConfigured()) {
    res.status(200).json({
      ok: false,
      configured: false,
      reason: EMAIL_NOT_CONFIGURED_REASON,
    });
    return;
  }

  let session;
  try {
    session = await resolveAlertSession(req, res);
  } catch (error) {
    res.status(error.status || 500).json({
      ok: false,
      configured: true,
      reason: 'OwnerFleet could not check your sign-in session.',
    });
    return;
  }

  if (!session?.userId) {
    res.status(401).json({
      ok: false,
      configured: true,
      reason: 'Sign in to send a test alert.',
    });
    return;
  }

  const sentAt = new Date();
  const message = buildTestAlertEmail({ sentAt });
  const result = await sendResendEmail({
    to: email,
    ...message,
  });

  if (!result.ok) {
    res.status(result.configured ? 502 : 200).json({
      ok: false,
      configured: result.configured,
      reason: result.reason || 'The test alert could not be sent.',
    });
    return;
  }

  res.status(200).json({
    ok: true,
    configured: true,
    sent: true,
    email,
    sentAt: sentAt.toISOString(),
    id: result.id,
  });
}
