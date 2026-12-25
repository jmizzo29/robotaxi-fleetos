// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import handler from './evaluate.js';
import { resetAlertRateLimits } from '../_lib/alertEmail.js';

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

describe('/api/alerts/evaluate', () => {
  beforeEach(() => {
    resetAlertRateLimits();
    delete process.env.RESEND_API_KEY;
  });

  it('returns the alerts that should fire without sending mail', async () => {
    const res = mockRes();
    await handler({
      method: 'POST',
      headers: {},
      body: {
        vehicles: [{
          vin: '5YJ3E1EA7NF000001',
          name: 'Night Shift',
          battery: 12,
          chargingState: 'Disconnected',
          state: 'online',
          syncedAt: '2026-12-24T15:10:00.000Z',
        }],
        briefItems: [
          { id: 'orlando-hub', city: 'Orlando', title: 'Orlando hub permit', summary: 'Permit on file.' },
          { id: 'austin-zone', city: 'Austin', title: 'Austin zone', summary: 'Austin only.' },
        ],
        prefs: {
          emailEnabled: true,
          deliveryEmail: 'owner@example.com',
          carExceptions: true,
          homeCityUpdates: true,
          quietHours: { enabled: false, start: '22:00', end: '07:00' },
        },
        homeCity: 'orlando',
        now: '2026-12-24T16:00:00.000Z',
        timeZone: 'America/New_York',
      },
    }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.dispatched).toBe(0);
    expect(res.body.alerts.some((alert) => alert.kind === 'battery')).toBe(true);
    expect(res.body.alerts.some((alert) => alert.briefId === 'orlando-hub')).toBe(true);
    expect(res.body.alerts.some((alert) => alert.briefId === 'austin-zone')).toBe(false);
  });

  it('includes low tire pressure and software update alerts from vehicle telemetry', async () => {
    const res = mockRes();
    await handler({
      method: 'POST',
      headers: {},
      body: {
        vehicles: [{
          vin: '5YJ3E1EA7NF000001',
          name: 'Night Shift',
          battery: 64,
          chargingState: 'Charging',
          state: 'online',
          syncedAt: '2026-12-24T15:10:00.000Z',
          vehicle_state: {
            tpms_pressure_rl: 2.3,
            software_update: { status: 'available', version: '2026.44.1' },
          },
        }],
        briefItems: [],
        prefs: {
          emailEnabled: true,
          deliveryEmail: 'owner@example.com',
          carExceptions: true,
          homeCityUpdates: false,
          quietHours: { enabled: false, start: '22:00', end: '07:00' },
        },
        now: '2026-12-24T16:00:00.000Z',
        timeZone: 'America/New_York',
      },
    }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.alerts.some((alert) => alert.kind === 'tires')).toBe(true);
    expect(res.body.alerts.some((alert) => alert.kind === 'software')).toBe(true);
  });

  it('requires sign-in before dispatching email alerts', async () => {
    const res = mockRes();
    await handler({
      method: 'POST',
      headers: {},
      body: {
        dispatch: true,
        vehicles: [],
        prefs: { emailEnabled: true, deliveryEmail: 'owner@example.com' },
      },
    }, res);

    expect(res.statusCode).toBe(401);
    expect(res.body.reason).toMatch(/sign in/i);
    expect(res.body.dispatched).toBe(0);
  });
});
