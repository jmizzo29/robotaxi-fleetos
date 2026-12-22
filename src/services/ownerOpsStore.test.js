import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  OWNER_OPS_KEY,
  applyDetectedHomeCity,
  defaultOwnerOps,
  normalizeOwnerOps,
  readOwnerOps,
  selectHomeCity,
} from './ownerOpsStore';

describe('home city preference persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('treats a legacy stored austin default as auto, not a manual pick', () => {
    window.localStorage.setItem(OWNER_OPS_KEY, JSON.stringify({ homeCity: 'austin' }));
    expect(readOwnerOps()).toMatchObject({
      homeCity: 'austin',
      homeCityManual: false,
    });
    expect(normalizeOwnerOps({ homeCity: 'austin' }).homeCityManual).toBe(false);
    expect(defaultOwnerOps().homeCityManual).toBe(false);
  });

  it('lets auto-detect replace a leftover austin default', () => {
    window.localStorage.setItem(OWNER_OPS_KEY, JSON.stringify({ homeCity: 'austin' }));
    expect(applyDetectedHomeCity('orlando')).toMatchObject({
      homeCity: 'orlando',
      homeCityManual: false,
    });
    expect(readOwnerOps().homeCity).toBe('orlando');
  });

  it('keeps an explicit Home City pick and ignores later auto-detect', () => {
    expect(selectHomeCity('tampa')).toMatchObject({
      homeCity: 'tampa',
      homeCityManual: true,
    });
    expect(applyDetectedHomeCity('orlando')).toMatchObject({
      homeCity: 'tampa',
      homeCityManual: true,
    });
    expect(readOwnerOps()).toMatchObject({
      homeCity: 'tampa',
      homeCityManual: true,
    });
  });
});
