// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const resolveAlertSession = vi.fn();
const sendResendEmail = vi.fn();

vi.mock('../_lib/alertEmail.js', async () => {
  const actual = await vi.importActual('../_lib/alertEmail.js');
  return {
    ...actual,
    resolveAlertSession: (...args) => resolveAlertSession(...args),
    sendResendEmail: (...args) => sendResendEmail(...args),
  };
});

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(key, value) {
      this.headers = { ...this.headers, [key]: value };
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('/api/alerts/test', () => {
  beforeEach(async () => {
    resolveAlertSession.mockReset();
    sendResendEmail.mockReset();
    delete process.env.RESEND_API_KEY;
    const { resetAlertRateLimits } = await import('../_lib/alertEmail.js');
    resetAlertRateLimits();
  });

  afterEach(() => {
    delete process.env.RESEND_API_KEY;
  });

  it('returns an honest unconfigured response and never pretends an email was sent', async () => {
    const { default: handler } = await import('./test.js');
    const res = mockRes();
    await handler({
      method: 'POST',
      headers: {},
      body: { email: 'owner@example.com' },
    }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      ok: false,
      configured: false,
      reason: 'Email delivery is not configured on this server yet.',
    });
    expect(sendResendEmail).not.toHaveBeenCalled();
  });

  it('rejects an invalid email before talking to the mail service', async () => {
    const { default: handler } = await import('./test.js');
    const res = mockRes();
    await handler({
      method: 'POST',
      headers: {},
      body: { email: 'not-an-email' },
    }, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(res.body.reason).toMatch(/valid email/i);
  });

  it('sends a real test email when Resend is configured and the owner is signed in', async () => {
    process.env.RESEND_API_KEY = 're_test_key';
    resolveAlertSession.mockResolvedValue({ userId: 'user-1', user: { email: 'owner@example.com' } });
    sendResendEmail.mockResolvedValue({ ok: true, configured: true, id: 'email_123' });

    const { default: handler } = await import('./test.js');
    const res = mockRes();
    await handler({
      method: 'POST',
      headers: {},
      body: { email: 'owner@example.com' },
    }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.sent).toBe(true);
    expect(res.body.email).toBe('owner@example.com');
    expect(res.body.sentAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(sendResendEmail).toHaveBeenCalledTimes(1);
    expect(sendResendEmail.mock.calls[0][0].to).toBe('owner@example.com');
  });

  it('asks the owner to sign in before sending when email delivery is configured', async () => {
    process.env.RESEND_API_KEY = 're_test_key';
    resolveAlertSession.mockResolvedValue(null);

    const { default: handler } = await import('./test.js');
    const res = mockRes();
    await handler({
      method: 'POST',
      headers: {},
      body: { email: 'owner@example.com' },
    }, res);

    expect(res.statusCode).toBe(401);
    expect(res.body.ok).toBe(false);
    expect(res.body.reason).toMatch(/sign in/i);
    expect(sendResendEmail).not.toHaveBeenCalled();
  });
});
