import { describe, expect, it } from 'vitest';
import handler from '../../api/owner-brief.js';

function mockRes() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(key, value) { this.headers[String(key)] = value; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

describe('owner brief api', () => {
  it('returns the bundled feed with no-store caching', () => {
    const res = mockRes();
    handler({ method: 'GET' }, res);
    expect(res.statusCode).toBe(200);
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.disclaimer).toMatch(/not live tesla telemetry/i);
  });

  it('rejects non-GET methods', () => {
    const res = mockRes();
    handler({ method: 'POST' }, res);
    expect(res.statusCode).toBe(405);
  });
});
