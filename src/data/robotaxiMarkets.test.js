import { describe, expect, it } from 'vitest';
import { MARKET_BULLETINS, ROBOTAXI_HUBS, bulletinsForCity, rolloutForCity } from './robotaxiMarkets';

describe('robotaxi markets', () => {
  it('keeps dated sourced bulletins for the four key cities', () => {
    const cities = new Set(MARKET_BULLETINS.map((item) => item.cityId));
    expect(cities).toEqual(new Set(['austin', 'miami', 'orlando', 'phoenix']));
    for (const item of MARKET_BULLETINS) {
      expect(item.dateLabel).toBeTruthy();
      expect(item.source).toBeTruthy();
      expect(item.statusLabel).toBeTruthy();
    }
  });

  it('marks Phoenix driverless testing as reported and unconfirmed', () => {
    const phoenix = bulletinsForCity('phoenix');
    expect(phoenix[0].status).toBe('unconfirmed');
    expect(phoenix[0].statusLabel).toMatch(/unconfirmed/i);
    expect(rolloutForCity('phoenix').sourceNote).toMatch(/not live tesla/i);
  });

  it('includes the permitted Orlando hub and Austin/Miami reference points', () => {
    expect(ROBOTAXI_HUBS.some((hub) => hub.address.includes('7312 Kingspointe'))).toBe(true);
    expect(ROBOTAXI_HUBS.some((hub) => hub.cityId === 'austin')).toBe(true);
    expect(ROBOTAXI_HUBS.some((hub) => hub.cityId === 'miami')).toBe(true);
  });
});
