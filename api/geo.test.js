// @vitest-environment node
import { describe, expect, it } from 'vitest';
import handler, { detectCityFromHeaders } from './geo.js';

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
  });

  it('decodes URL-encoded Vercel city headers in the region field', () => {
    const payload = detectCityFromHeaders({
      'x-vercel-ip-latitude': '34.0522',
      'x-vercel-ip-longitude': '-118.2437',
      'x-vercel-ip-city': 'Los%20Angeles',
      'x-vercel-ip-country-region': 'CA',
    });
    expect(payload.detected).toBe(true);
    expect(payload.region).toBe('Los Angeles, CA');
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
    });
  });

  it('sets no-store and never errors when headers are missing', () => {
    const res = mockRes();
    handler({ method: 'GET', headers: {} }, res);
    expect(res.statusCode).toBe(200);
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.body).toMatchObject({ detected: false, cityId: null });
  });
});
