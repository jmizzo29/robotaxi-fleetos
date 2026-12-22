import { describe, expect, it, vi } from 'vitest';
import {
  WAKE_PROGRESS_SYNCING,
  WAKE_PROGRESS_WAKING,
  WAKE_TIMEOUT_MESSAGE,
  hasFreshLiveTelemetry,
  isTransitionalWakeFailure,
  wakeAndSyncTeslaVehicle,
} from './teslaWakeSync';

const asleepVehicle = {
  vin: '5YJ3E1EA7NF000001',
  id: '11',
  display_name: 'Cybercab',
  state: 'asleep',
  telemetrySource: 'cached',
  telemetryCached: true,
};

const onlineVehicle = {
  vin: '5YJ3E1EA7NF000001',
  id: '11',
  display_name: 'Cybercab',
  state: 'online',
  status: 'PARKED',
  battery: 72,
  telemetrySource: 'live',
  telemetryCached: false,
};

function createClock() {
  let current = 0;
  return {
    now: () => current,
    sleep: async (ms) => {
      current += ms;
    },
  };
}

describe('wakeAndSyncTeslaVehicle', () => {
  it('finishes a single tap when the car is asleep and comes online on a later poll', async () => {
    const clock = createClock();
    const wake = vi.fn(async () => ({ state: 'asleep', waking: true }));
    const fetchVehicles = vi.fn()
      .mockResolvedValueOnce([{ ...asleepVehicle }])
      .mockResolvedValueOnce([{ ...asleepVehicle }])
      .mockResolvedValueOnce([{ ...onlineVehicle }]);
    const onProgress = vi.fn();

    const result = await wakeAndSyncTeslaVehicle(asleepVehicle, {
      wake,
      fetchVehicles,
      sleep: clock.sleep,
      now: clock.now,
      onProgress,
      intervalMs: 3000,
      timeoutMs: 30000,
      reissueAfterMs: 9000,
    });

    expect(wake).toHaveBeenCalledTimes(1);
    expect(fetchVehicles).toHaveBeenCalledTimes(3);
    expect(result.ok).toBe(true);
    expect(result.vehicle.state).toBe('online');
    expect(hasFreshLiveTelemetry(result.vehicle)).toBe(true);
    expect(onProgress).toHaveBeenCalledWith(WAKE_PROGRESS_WAKING);
    expect(onProgress).toHaveBeenCalledWith(WAKE_PROGRESS_SYNCING);
  });

  it('keeps polling through HTTP 408 and transitional asleep/offline states', async () => {
    const clock = createClock();
    const timeoutError = new Error('vehicle unavailable: vehicle is offline or asleep');
    timeoutError.status = 408;
    const wake = vi.fn(async () => {
      throw timeoutError;
    });
    const fetchVehicles = vi.fn()
      .mockRejectedValueOnce(timeoutError)
      .mockResolvedValueOnce([{ ...asleepVehicle, state: 'offline' }])
      .mockResolvedValueOnce([{ ...onlineVehicle }]);

    const result = await wakeAndSyncTeslaVehicle(asleepVehicle, {
      wake,
      fetchVehicles,
      sleep: clock.sleep,
      now: clock.now,
      intervalMs: 3000,
      timeoutMs: 30000,
    });

    expect(isTransitionalWakeFailure(timeoutError)).toBe(true);
    expect(result.ok).toBe(true);
    expect(result.vehicle.telemetrySource).toBe('live');
    expect(fetchVehicles).toHaveBeenCalledTimes(3);
  });

  it('exhausts the retry window with a clear timeout message', async () => {
    const clock = createClock();
    const wake = vi.fn(async () => ({ state: 'asleep', waking: true }));
    const fetchVehicles = vi.fn(async () => [{ ...asleepVehicle }]);

    await expect(wakeAndSyncTeslaVehicle(asleepVehicle, {
      wake,
      fetchVehicles,
      sleep: clock.sleep,
      now: clock.now,
      intervalMs: 3000,
      timeoutMs: 9000,
      reissueAfterMs: 30000,
    })).rejects.toMatchObject({
      code: 'TESLA_WAKE_TIMEOUT',
      message: WAKE_TIMEOUT_MESSAGE,
    });

    expect(wake).toHaveBeenCalledTimes(1);
    expect(fetchVehicles.mock.calls.length).toBeGreaterThan(1);
  });
});
