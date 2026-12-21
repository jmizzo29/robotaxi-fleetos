import { describe, expect, it } from 'vitest';
import {
  MARKET_BULLETINS,
  MARKET_CITIES,
  MARKET_NATIONAL_NOTES,
  ROBOTAXI_HUBS,
  bulletinsForCity,
  rolloutForCity,
} from './robotaxiMarkets';

describe('robotaxi markets', () => {
  it('keeps dated sourced bulletins for the covered cities', () => {
    const cities = new Set(MARKET_BULLETINS.map((item) => item.cityId));
    expect(MARKET_CITIES.map((city) => city.id)).toEqual(['austin', 'dallas', 'miami', 'orlando', 'tampa', 'phoenix']);
    expect(cities).toEqual(new Set(['austin', 'dallas', 'miami', 'orlando', 'tampa', 'phoenix']));
    for (const item of [...MARKET_BULLETINS, ...MARKET_NATIONAL_NOTES]) {
      expect(item.dateLabel).toBeTruthy();
      expect(item.source).toBeTruthy();
      expect(item.statusLabel).toBeTruthy();
    }
  });

  it('replaces the Dec 16 Round Rock pause with the Dec 20 partial resume', () => {
    const austin = bulletinsForCity('austin');
    expect(austin.some((item) => /partially resumed/i.test(item.title))).toBe(true);
    expect(austin.some((item) => item.date === '2026-12-20')).toBe(true);
    expect(austin.some((item) => /45 mph/i.test(item.title) && item.date === '2026-12-17')).toBe(true);
    expect(austin.some((item) => /paused/i.test(item.title))).toBe(false);
    expect(rolloutForCity('austin').headline).toMatch(/partially resumed/i);
    expect(rolloutForCity('austin').sourceNote).toMatch(/not live tesla/i);
  });

  it('marks Phoenix driverless testing as reported and unconfirmed', () => {
    const phoenix = bulletinsForCity('phoenix');
    expect(phoenix[0].status).toBe('unconfirmed');
    expect(phoenix[0].statusLabel).toMatch(/unconfirmed/i);
    expect(rolloutForCity('phoenix').sourceNote).toMatch(/not live tesla/i);
  });

  it('keeps national delivery, California, and NHTSA notes dated and sourced', () => {
    expect(MARKET_NATIONAL_NOTES.map((item) => item.id)).toEqual([
      'cybercab-first-delivery',
      'california-driverless-permit',
      'nhtsa-aq26-002',
    ]);
    expect(MARKET_NATIONAL_NOTES[0].detail).toMatch(/invite-only/i);
    expect(MARKET_NATIONAL_NOTES[0].detail).toMatch(/4\.64\.0/);
    expect(MARKET_NATIONAL_NOTES[0].detail).toMatch(/not been confirmed/i);
    expect(MARKET_NATIONAL_NOTES[1].date).toBe('2026-12-16');
    expect(MARKET_NATIONAL_NOTES[2].detail).toMatch(/AQ26-002/);
    expect(MARKET_NATIONAL_NOTES[2].detail).toMatch(/Sep 3/);
  });

  it('includes the permitted Orlando hub and Austin/Miami reference points', () => {
    expect(ROBOTAXI_HUBS.some((hub) => hub.address.includes('7312 Kingspointe'))).toBe(true);
    expect(ROBOTAXI_HUBS.some((hub) => hub.cityId === 'austin')).toBe(true);
    expect(ROBOTAXI_HUBS.some((hub) => hub.cityId === 'miami')).toBe(true);
  });
});
