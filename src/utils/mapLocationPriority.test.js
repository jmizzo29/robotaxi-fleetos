import { beforeEach, describe, expect, it } from 'vitest';
import { OWNER_OPS_KEY } from '../services/ownerOpsStore';
import { persistVehicleGps } from '../services/vehicleGpsCache';
import { hydrateVehicleWithCachedGps } from '../services/vehicleGpsCache';
import { pickMapLocationOrigin } from './mapLocationPriority';

const liveCar = {
  vin: '5YJ3E1EA7NF000001',
  isReal: true,
  latitude: 28.0947,
  longitude: -81.7234,
  city: 'Lake Alfred, FL',
};

const miamiIp = {
  latitude: 25.7617,
  longitude: -80.1918,
  cityId: 'miami',
  cityName: 'Miami',
  town: { label: 'Miami, FL' },
};

describe('pickMapLocationOrigin', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('prefers live car GPS over cached GPS, Home City, and IP geo', () => {
    persistVehicleGps(liveCar);
    window.localStorage.setItem(OWNER_OPS_KEY, JSON.stringify({ homeCity: 'orlando', homeCityManual: true }));

    const origin = pickMapLocationOrigin({
      vehicles: [liveCar],
      homeCity: 'orlando',
      homeCitySaved: true,
      ipOrigin: miamiIp,
    });

    expect(origin.source).toBe('vehicle');
    expect(origin.latitude).toBe(28.0947);
  });

  it('uses cached car GPS when the Tesla is asleep with no live fix', () => {
    persistVehicleGps(liveCar);
    const asleep = hydrateVehicleWithCachedGps({
      vin: liveCar.vin,
      isReal: true,
      status: 'ASLEEP',
    });

    const origin = pickMapLocationOrigin({
      vehicles: [asleep],
      homeCity: 'orlando',
      homeCitySaved: true,
      ipOrigin: miamiIp,
    });

    expect(origin.source).toBe('cached');
    expect(origin.latitude).toBe(28.0947);
    expect(origin.longitude).toBe(-81.7234);
  });

  it('prefers saved Home City over noisy 5G carrier IP geo', () => {
    window.localStorage.setItem(OWNER_OPS_KEY, JSON.stringify({ homeCity: 'orlando', homeCityManual: true }));

    const origin = pickMapLocationOrigin({
      vehicles: [{ vin: liveCar.vin, isReal: true, status: 'ASLEEP' }],
      homeCity: 'orlando',
      homeCitySaved: true,
      ipOrigin: miamiIp,
    });

    expect(origin.source).toBe('home');
    expect(origin.cityId).toBe('orlando');
    expect(origin.townLabel).toBe('Orlando, FL');
  });

  it('uses IP geo only when no car GPS or saved Home City exists', () => {
    const origin = pickMapLocationOrigin({
      vehicles: [{ vin: liveCar.vin, isReal: true, status: 'ASLEEP' }],
      ipOrigin: miamiIp,
    });

    expect(origin.source).toBe('ip');
    expect(origin.cityId).toBe('miami');
  });
});
