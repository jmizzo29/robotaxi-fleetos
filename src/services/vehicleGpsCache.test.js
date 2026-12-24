import { beforeEach, describe, expect, it } from 'vitest';
import {
  VEHICLE_GPS_CACHE_KEY,
  hydrateVehicleWithCachedGps,
  persistVehicleGps,
  readCachedVehicleGps,
} from './vehicleGpsCache';

const lakeAlfredCar = {
  vin: '5YJ3E1EA7NF000001',
  id: 'tesla-1',
  isReal: true,
  status: 'PARKED',
  latitude: 28.0947,
  longitude: -81.7234,
  city: 'Lake Alfred, FL',
};

describe('vehicleGpsCache', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists last-known GPS and town per vehicle', () => {
    const saved = persistVehicleGps(lakeAlfredCar);
    expect(saved).toMatchObject({
      latitude: 28.0947,
      longitude: -81.7234,
      town: 'Lake Alfred',
      state: 'FL',
    });
    expect(saved.updatedAt).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(VEHICLE_GPS_CACHE_KEY))[lakeAlfredCar.vin]).toMatchObject({
      town: 'Lake Alfred',
      state: 'FL',
    });
  });

  it('restores cached GPS when a later asleep sync has no live coordinates', () => {
    persistVehicleGps(lakeAlfredCar);
    const restored = hydrateVehicleWithCachedGps({
      vin: lakeAlfredCar.vin,
      id: 'tesla-1',
      isReal: true,
      status: 'ASLEEP',
    });

    expect(restored).toMatchObject({
      latitude: 28.0947,
      longitude: -81.7234,
      city: 'Lake Alfred, FL',
      gpsLastKnown: true,
    });
    expect(readCachedVehicleGps(restored).town).toBe('Lake Alfred');
  });
});
