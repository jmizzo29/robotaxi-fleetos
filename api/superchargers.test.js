// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from './superchargers.js';
import { nearbySuperchargers, resetSuperchargerCache } from './_lib/superchargers.js';
import { spawnSync } from 'node:child_process';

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

afterEach(() => {
  resetSuperchargerCache();
});

describe('/api/superchargers', () => {
  it('loads under Node ESM without a JSON import crash', () => {
    const result = spawnSync(
      process.execPath,
      ['--input-type=module', '-e', "import('./api/superchargers.js').then((mod) => { if (typeof mod.default !== 'function') process.exit(2); })"],
      { encoding: 'utf8' },
    );
    expect(result.status, result.stderr).toBe(0);
  });

  it('returns live open Superchargers near Lake Alfred without inventing availability', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ([
        {
          id: 8022,
          name: 'Winter Haven, FL',
          status: 'OPEN',
          stallCount: 8,
          powerKilowatt: 250,
          gps: { latitude: 28.007868, longitude: -81.729696 },
          address: { street: '1490 3rd St SW', city: 'Winter Haven', state: 'FL', zip: '33880' },
        },
        {
          id: 1,
          name: 'Not Open Yet',
          status: 'PLAN',
          stallCount: 8,
          gps: { latitude: 28.01, longitude: -81.72 },
          address: { city: 'Lake Alfred', state: 'FL' },
        },
      ]),
    }));

    const payload = await nearbySuperchargers({
      latitude: 28.0947,
      longitude: -81.7234,
      fetchImpl,
    });

    expect(payload.source).toBe('supercharge.info');
    expect(payload.stallAvailability).toBe('unavailable');
    expect(payload.sites).toHaveLength(1);
    expect(payload.sites[0].name).toBe('Winter Haven, FL');
    expect(payload.sites[0].stallCount).toBe(8);
    expect(payload.sites[0].miles).toBeGreaterThan(5);
  });

  it('falls back to the verified snapshot when the live feed fails', async () => {
    const payload = await nearbySuperchargers({
      latitude: 28.0947,
      longitude: -81.7234,
      fetchImpl: async () => {
        throw new Error('offline');
      },
    });

    expect(payload.source).toBe('verified-fallback');
    expect(payload.sites[0].name).toMatch(/Winter Haven, FL/);
    expect(payload.sites.every((site) => site.name && site.latitude && site.longitude)).toBe(true);
  });

  it('serves GET requests and rejects other methods', async () => {
    const res = mockRes();
    await handler({ method: 'GET', query: { lat: '28.0947', lng: '-81.7234', limit: '3' } }, res);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.sites)).toBe(true);

    const denied = mockRes();
    await handler({ method: 'POST', query: {} }, denied);
    expect(denied.statusCode).toBe(405);
  });
});
