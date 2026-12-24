// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import handler, { detectCityFromHeaders, detectTownFromQuery } from './geo.js';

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

describe('/api/geo', () => {
  it('resolves Lake Alfred / central Florida IP coordinates to Orlando', () => {
    const payload = detectCityFromHeaders({
      'x-vercel-ip-latitude': '28.0947',
      'x-vercel-ip-longitude': '-81.7234',
      'x-vercel-ip-city': 'Lake Alfred',
      'x-vercel-ip-country-region': 'FL',
    });

    expect(payload).toMatchObject({
      detected: true,
      cityId: 'orlando',
      cityName: 'Orlando',
      source: 'vercel-ip',
      region: 'Lake Alfred, FL',
    });
    expect(payload.distanceMiles).toBeGreaterThan(0);
    expect(payload.town?.label).toBe('Lake Alfred, FL');
    expect(payload.latitude).toBe(28.0947);
    expect(payload.longitude).toBe(-81.7234);
  });

  it('resolves Tampa, Austin, and Miami coordinates to those cities', () => {
    expect(detectCityFromHeaders({
      'x-vercel-ip-latitude': '27.9506',
      'x-vercel-ip-longitude': '-82.4572',
    }).cityId).toBe('tampa');
    expect(detectCityFromHeaders({
      'x-vercel-ip-latitude': '30.2672',
      'x-vercel-ip-longitude': '-97.7431',
    }).cityId).toBe('austin');
    expect(detectCityFromHeaders({
      'x-vercel-ip-latitude': '25.7617',
      'x-vercel-ip-longitude': '-80.1918',
    }).cityId).toBe('miami');
  });

  it('returns an undetected fallback when geo headers are missing', () => {
    expect(detectCityFromHeaders({})).toEqual({
      detected: false,
      cityId: null,
      cityName: null,
      distanceMiles: null,
      source: 'fallback',
      region: null,
      town: null,
      latitude: null,
      longitude: null,
    });
  });

  it('reverse-geocodes Lake Alfred coordinates to the actual town', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        address: { town: 'Lake Alfred', state: 'Florida' },
      }),
    }));

    const payload = await detectTownFromQuery(
      { lat: '28.0947', lng: '-81.7234' },
      { fetchImpl, env: {} },
    );

    expect(payload.town.label).toBe('Lake Alfred, FL');
    expect(payload.cityId).toBe('orlando');
    expect(payload.region).toBe('Lake Alfred, FL');
  });

  it('sets no-store and never errors when headers are missing', async () => {
    const res = mockRes();
    await handler({ method: 'GET', headers: {}, query: {} }, res);
    expect(res.statusCode).toBe(200);
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.body).toMatchObject({ detected: false, cityId: null });
  });
});
