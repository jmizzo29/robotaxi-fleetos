import { describe, expect, it } from 'vitest';
import {
  isTeslaVehicleOnline,
  isTransitionalTeslaStatus,
  teslaWakeAcceptedPayload,
  teslaWakeTimeoutPayload,
} from './teslaWake.js';

describe('Tesla wake helpers', () => {
  it('treats HTTP 408 and 504 as transitional wake states', () => {
    expect(isTransitionalTeslaStatus(408)).toBe(true);
    expect(isTransitionalTeslaStatus(504)).toBe(true);
    expect(isTransitionalTeslaStatus(500)).toBe(false);
  });

  it('marks an accepted wake as still waking while Tesla reports asleep', () => {
    const payload = teslaWakeAcceptedPayload({
      response: { vin: '5YJ3', state: 'asleep' },
    });
    expect(payload.waking).toBe(true);
    expect(payload.retryable).toBe(true);
    expect(isTeslaVehicleOnline(payload.response)).toBe(false);
  });

  it('marks an accepted wake complete once Tesla reports online', () => {
    const payload = teslaWakeAcceptedPayload({
      response: { vin: '5YJ3', state: 'online' },
    });
    expect(payload.waking).toBe(false);
    expect(payload.retryable).toBe(false);
  });

  it('returns a retryable payload when Tesla times out during wake_up', () => {
    const payload = teslaWakeTimeoutPayload({ message: 'vehicle unavailable: vehicle is offline or asleep' });
    expect(payload.waking).toBe(true);
    expect(payload.retryable).toBe(true);
    expect(payload.response.state).toBe('offline');
  });
});
