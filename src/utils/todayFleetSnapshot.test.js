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
    expect(snapshot.locationLabel).toBe('—');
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

  it('chooses preview, connected, and disconnected modes honestly', () => {
    expect(todaySnapshotMode({ preview: true, realFleet: [{ preview: true }] })).toBe('preview');
    expect(todaySnapshotMode({ realFleet: [{ vin: '1' }] })).toBe('connected');
    expect(todaySnapshotMode({ realFleet: [], teslaConnectNeeded: true })).toBe('disconnected');
  });
});
