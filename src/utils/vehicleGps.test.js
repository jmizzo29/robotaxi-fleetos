import { describe, expect, it } from 'vitest';
import { hasGpsFix } from './mapTruthUtils';
import { pickVehicleGpsOrigin, readVehicleGps } from './vehicleGps';

describe('vehicle GPS origin', () => {
  it('reads asleep vehicle GPS from top-level or drive_state coordinates', () => {
    expect(readVehicleGps({
      status: 'ASLEEP',
      latitude: 28.0947,
      longitude: -81.7234,
    })).toMatchObject({ latitude: 28.0947, longitude: -81.7234 });

    expect(readVehicleGps({
      status: 'ASLEEP',
      drive_state: { latitude: 28.0947, longitude: -81.7234 },
    })).toMatchObject({ latitude: 28.0947, longitude: -81.7234 });
  });

  it('does not treat missing coordinates as a GPS fix', () => {
    expect(hasGpsFix({ latitude: null, longitude: null })).toBe(false);
    expect(hasGpsFix({ latitude: '', longitude: '' })).toBe(false);
    expect(hasGpsFix({})).toBe(false);
    expect(pickVehicleGpsOrigin([{ latitude: null, longitude: null }])).toBeNull();
  });

  it('rejects Null Island coordinates as missing GPS', () => {
    expect(readVehicleGps({ latitude: 0, longitude: 0 })).toBeNull();
    expect(readVehicleGps({ latitude: 0.0004, longitude: -0.0002 })).toBeNull();
    expect(hasGpsFix({ latitude: 0, longitude: 0 })).toBe(false);
    expect(pickVehicleGpsOrigin([{ latitude: 0, longitude: 0 }])).toBeNull();
  });
});
