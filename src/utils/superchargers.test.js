import { describe, expect, it } from 'vitest';
import { VERIFIED_SUPERCHARGERS } from '../data/verifiedSuperchargers';
import {
  closestSuperchargers,
  directionsUrl,
  stallCountLabel,
} from './superchargers';

const LAKE_ALFRED = { latitude: 28.0947, longitude: -81.7234 };

describe('closest Superchargers', () => {
  it('sorts verified open Superchargers around Lake Alfred by distance', () => {
    const closest = closestSuperchargers(LAKE_ALFRED, VERIFIED_SUPERCHARGERS, { limit: 5, radiusMiles: 25 });
    expect(closest.length).toBeGreaterThanOrEqual(3);
    expect(closest[0].name).toMatch(/Winter Haven, FL/);
    expect(closest[0].miles).toBeLessThan(closest[1].miles);
    expect(closest[0].stallCount).toBeGreaterThan(0);
    expect(closest.every((site) => site.source === 'supercharge.info')).toBe(true);
    expect(closest.map((site) => site.name).join(' ')).not.toMatch(/fake|sample charger/i);
  });

  it('labels published stall totals and builds a directions link', () => {
    expect(stallCountLabel({ stallCount: 8 })).toBe('8 stalls');
    expect(stallCountLabel({ stallCount: 0 })).toBeNull();
    expect(directionsUrl(LAKE_ALFRED, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'))
      .toMatch(/maps\.apple\.com/);
    expect(directionsUrl(LAKE_ALFRED, 'Mozilla/5.0'))
      .toMatch(/google\.com\/maps\/dir/);
  });
});
