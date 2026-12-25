import { describe, expect, it } from 'vitest';
import { buildTodayVehicleSnapshot, chargingPlugLabel, todaySnapshotMode } from './todayFleetSnapshot';

describe('today fleet snapshot', () => {
  it('shows dashes instead of invented telemetry when fields are missing', () => {
    const snapshot = buildTodayVehicleSnapshot({
      name: 'Cybercab',
      status: 'ASLEEP',
      state: 'asleep',
      telemetryCached: true,
    });
    expect(snapshot.batteryLabel).toBe('—');
    expect(snapshot.locationLabel).toBe('Waiting for GPS');
    expect(snapshot.odometerLabel).toBe('—');
    expect(snapshot.rangeLabel).toBe('—');
    expect(snapshot.presenceLabel).toBe('Asleep · cached');
    expect(snapshot.sourceLabel).toBe('Asleep · cached');
  });

  it('maps charging and plug labels from Tesla charging state', () => {
    expect(chargingPlugLabel({ chargingState: 'Charging' })).toBe('Charging');
    expect(chargingPlugLabel({ chargingState: 'Disconnected' })).toBe('Unplugged');
    expect(chargingPlugLabel({ chargingState: 'Complete' })).toBe('Plugged in');
    expect(chargingPlugLabel({})).toBe('—');
  });

  it('never renders Null Island coordinates and falls back to a cached town', () => {
    window.localStorage.clear();
    const snapshot = buildTodayVehicleSnapshot({
      vin: '5YJ3E1EA7NF000001',
      name: 'OCE',
      status: 'ASLEEP',
      state: 'asleep',
      telemetryCached: true,
      latitude: 0,
      longitude: 0,
    });
    expect(snapshot.locationLabel).not.toMatch(/0\.000,\s*0\.000/);
    expect(snapshot.locationLabel).toBe('Waiting for GPS');

    window.localStorage.setItem('ownerfleet_vehicle_gps_v1', JSON.stringify({
      '5YJ3E1EA7NF000001': {
        latitude: 28.0947,
        longitude: -81.7234,
        town: 'Lake Alfred',
        state: 'FL',
        odometer: 18420,
      },
    }));
    const restored = buildTodayVehicleSnapshot({
      vin: '5YJ3E1EA7NF000001',
      name: 'OCE',
      status: 'ASLEEP',
      state: 'asleep',
      telemetryCached: true,
      latitude: 0,
      longitude: 0,
    });
    expect(restored.locationLabel).toBe('Lake Alfred, FL');
    expect(restored.odometerLabel).toBe('18,420 mi');
  });

  it('chooses preview, connected, and disconnected modes honestly', () => {
    expect(todaySnapshotMode({ preview: true, realFleet: [{ preview: true }] })).toBe('preview');
    expect(todaySnapshotMode({ realFleet: [{ vin: '1' }] })).toBe('connected');
    expect(todaySnapshotMode({ realFleet: [], teslaConnectNeeded: true })).toBe('disconnected');
  });
});
