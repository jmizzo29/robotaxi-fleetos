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

  it('pins the planned private Tampa Robotaxi hub near the airport', () => {
    const tampa = ROBOTAXI_HUBS.find((hub) => hub.id === 'tampa-dale-mabry');
    expect(tampa).toMatchObject({
      cityId: 'tampa',
      address: '4636 N Dale Mabry Hwy, Tampa, FL 33614',
      kind: 'hub',
      status: 'planned',
      statusLabel: 'Planned · private',
    });
    expect(tampa.latitude).toBeCloseTo(27.985922, 5);
    expect(tampa.longitude).toBeCloseTo(-82.506454, 5);
    expect(tampa.detail).toMatch(/48 V4 stalls/i);
    expect(tampa.detail).toMatch(/not open to the public or private owners/i);
    expect(tampa.source).toMatch(/RobotaxiRadar/i);
    expect(rolloutForCity('tampa').hubs.some((hub) => hub.id === 'tampa-dale-mabry')).toBe(true);
  });

  it('pins the pre-application Tampa Airport private hub on W Nassau', () => {
    const tampaHubs = ROBOTAXI_HUBS.filter((hub) => hub.cityId === 'tampa');
    expect(tampaHubs.map((hub) => hub.id)).toEqual(['tampa-dale-mabry', 'tampa-w-nassau']);
    const nassau = ROBOTAXI_HUBS.find((hub) => hub.id === 'tampa-w-nassau');
    expect(nassau).toMatchObject({
      cityId: 'tampa',
      address: '5102 W Nassau St, Tampa, FL 33607',
      kind: 'hub',
      status: 'planned',
      statusLabel: 'Pre-application · private',
    });
    expect(nassau.latitude).toBeCloseTo(27.954138, 5);
    expect(nassau.longitude).toBeCloseTo(-82.530371, 5);
    expect(nassau.detail).toMatch(/48 V4 stalls/i);
    expect(nassau.detail).toMatch(/not open to the public or private owners/i);
    expect(nassau.source).toMatch(/RobotaxiRadar/i);
    expect(rolloutForCity('tampa').hubs.some((hub) => hub.id === 'tampa-w-nassau')).toBe(true);
    expect(rolloutForCity('tampa').headline).toMatch(/five private tesla charging hubs/i);
    expect(rolloutForCity('tampa').headline).toMatch(/88–136 stalls/);
  });

  it('pins the county-approved private Las Vegas Robotaxi depot on Fremont', () => {
    const depot = ROBOTAXI_HUBS.find((hub) => hub.id === 'las-vegas-fremont');
    expect(depot).toMatchObject({
      cityId: 'las-vegas',
      address: '3338 Fremont St, Las Vegas, NV 89104',
      kind: 'hub',
      status: 'planned',
      statusLabel: 'Approved · private',
    });
    expect(depot.latitude).toBeCloseTo(36.146226, 5);
    expect(depot.longitude).toBeCloseTo(-115.102970, 5);
    expect(depot.detail).toMatch(/48 EV charging stalls/i);
    expect(depot.detail).toMatch(/273-space/i);
    expect(depot.detail).toMatch(/not a public charger/i);
    expect(depot.source).toMatch(/RobotaxiRadar/i);
    expect(ROBOTAXI_HUBS.filter((hub) => /3338 Fremont/i.test(hub.address))).toHaveLength(1);
  });
});
