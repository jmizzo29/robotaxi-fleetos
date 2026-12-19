import { describe, expect, it } from 'vitest';
import { nearestReachPoint, vehicleHubReach } from './hubReach';
import { ROBOTAXI_HUBS } from '../data/robotaxiMarkets';
import { milesBetween } from './geoDistance';

describe('hub reach', () => {
  it('pins the Orlando Kingspointe hub and finds the nearest point', () => {
    const orlando = ROBOTAXI_HUBS.find((hub) => hub.id === 'orlando-kingspointe');
    expect(orlando.address).toMatch(/7312 Kingspointe/);
    const vehicle = { latitude: 28.5383, longitude: -81.3792 };
    const nearest = nearestReachPoint(vehicle, ROBOTAXI_HUBS);
    expect(nearest.point.cityId).toBe('orlando');
    expect(nearest.miles).toBeGreaterThan(0);
  });

  it('estimates battery needed as a modeled figure', () => {
    const reach = vehicleHubReach(
      { latitude: 30.2672, longitude: -97.7431 },
      { hubs: ROBOTAXI_HUBS },
    );
    expect(reach.known).toBe(true);
    expect(reach.batteryNeeded).toBeGreaterThan(0);
    expect(reach.milesLabel).toMatch(/mi/);
  });

  it('lets an owner staging spot beat a farther Tesla hub', () => {
    const vehicle = { latitude: 30.27, longitude: -97.74 };
    const spots = [{ id: 'home', name: 'Home charger', latitude: 30.2701, longitude: -97.7401, kind: 'charging' }];
    const reach = vehicleHubReach(vehicle, { hubs: ROBOTAXI_HUBS, spots });
    expect(reach.ownerSpot).toBe(true);
    expect(reach.name).toBe('Home charger');
    expect(milesBetween(vehicle, spots[0])).toBeLessThan(1);
  });
});
