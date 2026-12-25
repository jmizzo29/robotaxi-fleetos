import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { persistVehicleGps } from './vehicleGpsCache';
import { mergeWithSimulation, wakeTeslaVehicle } from './teslaService';

vi.mock('./authTokenStore', () => ({
  getAuthToken: vi.fn(async () => 'token'),
}));

const demoFleet = [
  { id: 'CAR-001', isReal: false, revenue: 4822, utilization: 72, city: 'Lakeland' },
  { id: 'CAR-002', isReal: false, revenue: 3910, utilization: 64, city: 'Orlando' },
];

describe('mergeWithSimulation', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns only real Teslas and never appends CAR-001–004', () => {
    const real = [{ id: 'abc', vin: '5YJ3', display_name: 'Model Y', state: 'online', battery: 81 }];
    const merged = mergeWithSimulation(real, demoFleet);
    expect(merged).toHaveLength(1);
    expect(merged[0].isReal).toBe(true);
    expect(merged.some((vehicle) => String(vehicle.id).startsWith('CAR-'))).toBe(false);
  });

  it('does not invent utilization that would trigger a demand surge', () => {
    const real = [{ id: 'abc', vin: '5YJ3', display_name: 'Model Y', state: 'parked', battery: 81 }];
    const [vehicle] = mergeWithSimulation(real, demoFleet);
    expect(vehicle.utilization).toBeUndefined();
    expect(vehicle.revenue).toBe(0);
  });

  it('drops demo cars when Tesla sync returns no vehicles', () => {
    expect(mergeWithSimulation([], demoFleet)).toEqual([]);
    expect(mergeWithSimulation(null, demoFleet)).toEqual([]);
  });

  it('keeps previously synced Teslas when a later sync is empty', () => {
    const previous = [{ id: 'tesla-1', vin: '5YJ3', isReal: true, display_name: 'Model Y' }];
    expect(mergeWithSimulation([], [...previous, ...demoFleet])).toEqual(previous);
  });

  it('labels cached asleep telemetry as last known without inventing a wake', () => {
    const [vehicle] = mergeWithSimulation([{
      id: 'abc',
      vin: '5YJ3',
      display_name: 'Model Y',
      state: 'asleep',
      battery: 61,
      telemetrySource: 'cached',
      telemetryCached: true,
    }], demoFleet);
    expect(vehicle.assignment).toMatch(/last known/i);
    expect(vehicle.telemetryCached).toBe(true);
    expect(vehicle.battery).toBe(61);
  });

  it('restores last-known GPS from local cache when an asleep sync has no coordinates', () => {
    persistVehicleGps({
      vin: '5YJ3',
      latitude: 28.0947,
      longitude: -81.7234,
      city: 'Lake Alfred, FL',
    });
    const [vehicle] = mergeWithSimulation([{
      id: 'abc',
      vin: '5YJ3',
      display_name: 'Model Y',
      state: 'asleep',
      battery: 61,
    }], demoFleet);
    expect(vehicle.latitude).toBe(28.0947);
    expect(vehicle.longitude).toBe(-81.7234);
    expect(vehicle.gpsLastKnown).toBe(true);
    expect(vehicle.city).toMatch(/Lake Alfred/);
  });

  it('rejects Null Island GPS from Tesla and restores cached town plus odometer', () => {
    persistVehicleGps({
      vin: '5YJ3',
      latitude: 28.0947,
      longitude: -81.7234,
      city: 'Lake Alfred, FL',
      odometer: 18420,
    });
    const [vehicle] = mergeWithSimulation([{
      id: 'abc',
      vin: '5YJ3',
      display_name: 'Model Y',
      state: 'asleep',
      battery: 61,
      latitude: 0,
      longitude: 0,
      telemetrySource: 'cached',
      telemetryCached: true,
    }], demoFleet);
    expect(vehicle.latitude).toBe(28.0947);
    expect(vehicle.longitude).toBe(-81.7234);
    expect(vehicle.city).toMatch(/Lake Alfred/);
    expect(vehicle.odometer).toBe(18420);
  });
});

describe('wakeTeslaVehicle', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('treats HTTP 408 as a transitional waking state instead of a hard failure', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: false,
      status: 408,
      text: async () => JSON.stringify({
        error: 'TESLA_WAKE_UNAVAILABLE',
        message: 'vehicle unavailable: vehicle is offline or asleep',
      }),
    })));

    await expect(wakeTeslaVehicle({ vin: '5YJ3E1EA7NF000001' })).resolves.toMatchObject({
      waking: true,
      retryable: true,
    });
  });
});
