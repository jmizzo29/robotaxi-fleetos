// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../_lib/auth.js', () => ({
  getSession: vi.fn(),
  getTeslaScopeStatusForSession: vi.fn(),
  teslaRequestForSession: vi.fn(),
}));

import handler from './charging-history.js';
import { getSession, getTeslaScopeStatusForSession, teslaRequestForSession } from '../_lib/auth.js';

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

describe('/api/tesla/charging-history', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns billed Supercharger sessions from Tesla charging history', async () => {
    getSession.mockResolvedValue({ id: 'sess', userId: 'user-1' });
    getTeslaScopeStatusForSession.mockResolvedValue({
      connected: true,
      hasChargingCmds: true,
      scopes: ['vehicle_charging_cmds'],
    });
    teslaRequestForSession.mockResolvedValue({
      response: {
        data: [{
          sessionId: 'sess-9',
          vin: '5YJ3E1EA7KF000001',
          chargeStartDateTime: '2026-12-10T18:00:00Z',
          siteLocationName: 'Supercharger Austin',
          fees: [{ totalDue: 18.22, currencyCode: 'USD', uom: 'kWh', usageBase: 38.1 }],
        }],
        hasMoreData: false,
      },
    });

    const res = mockRes();
    await handler({ method: 'GET', query: { vin: '5YJ3E1EA7KF000001' } }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.expenses).toHaveLength(1);
    expect(res.body.expenses[0]).toMatchObject({
      externalId: 'sess-9',
      amount: 18.22,
      category: 'Charging',
      location: 'Supercharger Austin',
    });
    expect(teslaRequestForSession).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      '/api/1/dx/charging/history',
      expect.objectContaining({
        params: expect.objectContaining({
          vin: '5YJ3E1EA7KF000001',
          pageNo: 1,
          pageSize: 50,
        }),
      }),
    );
    const teslaParams = teslaRequestForSession.mock.calls[0][3].params;
    expect(teslaParams.sortBy).toBeUndefined();
    expect(teslaParams.sortOrder).toBeUndefined();
    expect(teslaParams).not.toHaveProperty('sortBy');
    expect(Object.keys(teslaParams).sort()).toEqual(['endTime', 'pageNo', 'pageSize', 'startTime', 'vin']);
  });

  it('does not send sortBy=charge_start_datetime and returns sessions newest-first', async () => {
    getSession.mockResolvedValue({ id: 'sess', userId: 'user-1' });
    getTeslaScopeStatusForSession.mockResolvedValue({
      connected: true,
      hasChargingCmds: true,
      scopes: ['vehicle_charging_cmds'],
    });
    teslaRequestForSession.mockResolvedValue({
      response: {
        data: [
          {
            sessionId: 'older',
            vin: '5YJ3E1EA7KF000001',
            chargeStartDateTime: '2026-12-01T18:00:00Z',
            siteLocationName: 'Supercharger Tampa',
            fees: [{ totalDue: 9.5, currencyCode: 'USD' }],
          },
          {
            sessionId: 'newer',
            vin: '5YJ3E1EA7KF000001',
            chargeStartDateTime: '2026-12-20T18:00:00Z',
            siteLocationName: 'Supercharger Orlando',
            fees: [{ totalDue: 14.1, currencyCode: 'USD' }],
          },
        ],
        hasMoreData: false,
      },
    });

    const res = mockRes();
    await handler({ method: 'GET', query: { vin: '5YJ3E1EA7KF000001' } }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.expenses.map((bill) => bill.externalId)).toEqual(['newer', 'older']);
    const teslaParams = teslaRequestForSession.mock.calls[0][3].params;
    expect(JSON.stringify(teslaParams)).not.toMatch(/charge_start_datetime/);
    expect(teslaParams.sortBy).toBeUndefined();
    expect(teslaParams.sortOrder).toBeUndefined();
  });

  it('returns an honest reconnect payload when charging scope is missing', async () => {
    getSession.mockResolvedValue({ id: 'sess', userId: 'user-1' });
    getTeslaScopeStatusForSession.mockResolvedValue({
      connected: true,
      hasChargingCmds: false,
      scopes: ['vehicle_device_data'],
    });

    const res = mockRes();
    await handler({ method: 'GET', query: {} }, res);

    expect(res.statusCode).toBe(403);
    expect(res.body).toMatchObject({
      ok: false,
      needsReconnect: true,
    });
    expect(res.body.reason).toMatch(/vehicle_charging_cmds/);
    expect(teslaRequestForSession).not.toHaveBeenCalled();
  });

  it('treats Tesla 403 charging-history errors as a reconnect, never fabricated bills', async () => {
    getSession.mockResolvedValue({ id: 'sess', userId: 'user-1' });
    getTeslaScopeStatusForSession.mockResolvedValue({
      connected: true,
      hasChargingCmds: true,
      scopes: ['vehicle_charging_cmds'],
    });
    const error = new Error('Unauthorized missing scopes: vehicle_charging_cmds');
    error.status = 403;
    teslaRequestForSession.mockRejectedValue(error);

    const res = mockRes();
    await handler({ method: 'GET', query: { vin: '5YJ3E1EA7KF000001' } }, res);

    expect(res.statusCode).toBe(403);
    expect(res.body.ok).toBe(false);
    expect(res.body.needsReconnect).toBe(true);
    expect(res.body.expenses).toBeUndefined();
  });
});
