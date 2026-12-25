import { describe, expect, it } from 'vitest';
import { applyVehiclePrivacy, roundCoordinate } from './security.js';

describe('vehicle location privacy', () => {
  it('does not coerce missing coordinates to Null Island', () => {
    expect(roundCoordinate(null)).toBeNull();
    expect(roundCoordinate(undefined)).toBeNull();
    expect(roundCoordinate('')).toBeNull();

    const rounded = applyVehiclePrivacy({
      latitude: null,
      longitude: null,
      drive_state: { latitude: null, longitude: null },
    }, 'rounded');
    expect(rounded.latitude).toBeNull();
    expect(rounded.longitude).toBeNull();
    expect(rounded.drive_state.latitude).toBeNull();
  });

  it('drops Null Island coordinates instead of publishing 0, 0', () => {
    const rounded = applyVehiclePrivacy({
      latitude: 0,
      longitude: 0,
    }, 'rounded');
    expect(rounded.latitude).toBeNull();
    expect(rounded.longitude).toBeNull();
  });
});
