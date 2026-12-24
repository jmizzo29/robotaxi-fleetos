import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OWNER_OPS_KEY, readOwnerOps, selectHomeCity } from './ownerOpsStore';
import {
  resetHomeCityAutoDetectForTests,
  runHomeCityAutoDetect,
} from './homeCityDetect';

describe('runHomeCityAutoDetect', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetHomeCityAutoDetectForTests();
  });

  afterEach(() => {
    window.localStorage.clear();
    resetHomeCityAutoDetectForTests();
    vi.unstubAllGlobals();
  });

  it('applies the /api/geo city when the owner has not picked one', async () => {
    window.localStorage.setItem(OWNER_OPS_KEY, JSON.stringify({ homeCity: 'austin' }));
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ detected: true, cityId: 'orlando', cityName: 'Orlando' }),
    }));

    await runHomeCityAutoDetect({ fetchImpl });
    expect(readOwnerOps()).toMatchObject({ homeCity: 'orlando', homeCityManual: false });
  });

  it('does not override an explicit Home City pick', async () => {
    selectHomeCity('austin');
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ detected: true, cityId: 'orlando', cityName: 'Orlando' }),
    }));

    await runHomeCityAutoDetect({ fetchImpl });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(readOwnerOps()).toMatchObject({ homeCity: 'austin', homeCityManual: true });
  });

  it('does not let Miami IP geo overwrite a saved Orlando Home City', async () => {
    window.localStorage.setItem(OWNER_OPS_KEY, JSON.stringify({ homeCity: 'orlando' }));
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ detected: true, cityId: 'miami', cityName: 'Miami' }),
    }));

    await runHomeCityAutoDetect({ fetchImpl });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(readOwnerOps()).toMatchObject({ homeCity: 'orlando', homeCityManual: false });
  });

  it('leaves the current city alone when /api/geo cannot detect', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ detected: false, cityId: null }),
    }));

    await runHomeCityAutoDetect({ fetchImpl });
    expect(readOwnerOps().homeCity).toBe('austin');
  });
});
