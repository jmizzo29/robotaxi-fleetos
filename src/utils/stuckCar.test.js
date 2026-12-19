import { describe, expect, it } from 'vitest';
import { isIdleAwayFromCharger, stuckCarSummary } from './stuckCar';
import { ROBOTAXI_HUBS } from '../data/robotaxiMarkets';

const hub = ROBOTAXI_HUBS.find((item) => item.id === 'austin-ben-white');

describe('stuck car detection', () => {
  it('flags a parked car with GPS away from hubs and chargers', () => {
    const vehicle = {
      name: 'Cab A',
      isReal: true,
      status: 'PARKED',
      battery: 54,
      latitude: 30.2672,
      longitude: -97.7431,
    };
    expect(isIdleAwayFromCharger(vehicle, { hubs: ROBOTAXI_HUBS })).toBe(true);
    const summary = stuckCarSummary(vehicle);
    expect(summary.source).toMatch(/live tesla/i);
  });

  it('does not flag a car that is charging or sitting at a hub', () => {
    expect(isIdleAwayFromCharger({
      status: 'CHARGING',
      latitude: 30.2672,
      longitude: -97.7431,
    })).toBe(false);
    expect(isIdleAwayFromCharger({
      status: 'PARKED',
      latitude: hub.latitude,
      longitude: hub.longitude,
    }, { hubs: ROBOTAXI_HUBS })).toBe(false);
  });

  it('labels preview and demo cars separately from live telemetry', () => {
    const vehicle = { name: 'Sample', status: 'ASLEEP', isReal: false };
    expect(stuckCarSummary(vehicle, { preview: true }).source).toMatch(/preview/i);
    expect(stuckCarSummary(vehicle, { mock: true }).source).toMatch(/simulated|demo/i);
  });
});
