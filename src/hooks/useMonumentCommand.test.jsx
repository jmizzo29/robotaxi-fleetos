import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TESLA_CONNECT_COPY, TESLA_NOT_CONNECTED_API_MESSAGE } from '../utils/teslaConnectState';
import { wakeAndSyncTeslaVehicle } from '../services/teslaWakeSync';
import useMonumentCommand from './useMonumentCommand';

const getFleetOsSession = vi.fn();
const startTeslaOAuth = vi.fn(() => ({ ok: true }));

vi.mock('../auth/FleetAuthContext', () => ({
  useFleetAuthStatus: () => ({ user: { firstName: 'Owner' } }),
}));

vi.mock('../services/sessionService', () => ({
  getFleetOsSession: (...args) => getFleetOsSession(...args),
  logoutFleetOsAccount: vi.fn(),
}));

vi.mock('../services/teslaHealthService', () => ({
  startTeslaOAuth: (...args) => startTeslaOAuth(...args),
}));

vi.mock('../services/teslaService', () => ({
  wakeTeslaVehicle: vi.fn(),
  getTeslaVehicles: vi.fn(),
}));

vi.mock('../services/teslaWakeSync', async () => {
  const actual = await vi.importActual('../services/teslaWakeSync');
  return {
    ...actual,
    wakeAndSyncTeslaVehicle: vi.fn(),
  };
});

vi.mock('../services/betaCompliance', () => ({
  clearLocalComplianceState: vi.fn(),
}));

function fleetPage(result) {
  return result.current.pages.find((page) => page.id === 'fleet');
}

describe('useMonumentCommand disconnected Tesla fleet CTA', () => {
  beforeEach(() => {
    getFleetOsSession.mockReset();
    startTeslaOAuth.mockClear();
    getFleetOsSession.mockResolvedValue({ authenticated: true, teslaConnected: false });
  });

  it('shows Connect Tesla once the signed-in account has no Tesla link', async () => {
    const onSync = vi.fn();
    const { result } = renderHook(() => useMonumentCommand({
      fleet: [],
      realFleet: [],
      realSyncStatus: {
        state: 'error',
        message: TESLA_NOT_CONNECTED_API_MESSAGE,
        code: 'TESLA_NOT_CONNECTED',
      },
      onSync,
    }));

    await waitFor(() => {
      expect(fleetPage(result).footer.doItLabel).toBe('Connect Tesla');
    });

    const page = fleetPage(result);
    expect(page.hero.amount).toBe('0/0');
    expect(page.hero.subline).toBe('no vehicles yet');
    expect(page.footer.line).toBe(TESLA_CONNECT_COPY);
    expect(page.footer.line).not.toBe(page.hero.subline);
    expect(page.footer.line).not.toMatch(/OwnerFleet user before syncing telemetry/);
    expect(page.footer.doItLabel).not.toBe('Sync Tesla');

    page.footer.onDoItOverride();
    expect(startTeslaOAuth).toHaveBeenCalledWith('overview');
    expect(onSync).not.toHaveBeenCalled();
  });

  it('routes a disconnected Sync Tesla tap into the Tesla connect flow', async () => {
    const onSync = vi.fn();
    const { result } = renderHook(() => useMonumentCommand({
      fleet: [],
      realFleet: [],
      realSyncStatus: { state: 'idle' },
      onSync,
    }));

    await waitFor(() => {
      expect(result.current.teslaConnectNeeded).toBe(true);
    });

    fleetPage(result).footer.onDoItOverride();
    expect(startTeslaOAuth).toHaveBeenCalledWith('overview');
    expect(onSync).not.toHaveBeenCalled();
  });

  it('keeps Sync Tesla when the Tesla account is already linked', async () => {
    getFleetOsSession.mockResolvedValue({ authenticated: true, teslaConnected: true });
    const onSync = vi.fn();
    const { result } = renderHook(() => useMonumentCommand({
      fleet: [],
      realFleet: [],
      realSyncStatus: { state: 'idle' },
      onSync,
    }));

    await waitFor(() => {
      expect(result.current.teslaAccountConnected).toBe(true);
    });

    const page = fleetPage(result);
    expect(page.footer.doItLabel).toBe('Sync Tesla');
    page.footer.onDoItOverride();
    expect(onSync).toHaveBeenCalledWith({ force: true });
    expect(startTeslaOAuth).not.toHaveBeenCalled();
  });
});

describe('useMonumentCommand Grow preview close', () => {
  beforeEach(() => {
    getFleetOsSession.mockReset();
    startTeslaOAuth.mockClear();
    getFleetOsSession.mockResolvedValue({ authenticated: true, teslaConnected: false });
  });

  it('closes the Grow preview when Close preview runs with no staging command', async () => {
    const onQueueCommand = vi.fn();
    const { result } = renderHook(() => useMonumentCommand({
      fleet: [],
      realFleet: [],
      realSyncStatus: { state: 'idle' },
      onQueueCommand,
    }));

    await waitFor(() => {
      expect(result.current.growPayload.primaryLabel).toBe('Close preview');
    });

    act(() => {
      result.current.handleDoIt('grow');
    });
    expect(result.current.exploreOpen).toBe(true);
    expect(result.current.growPayload.city).toBe('Tampa');
    expect(result.current.growPayload.command).toBeNull();

    act(() => {
      result.current.handleCompareMarket();
    });
    expect(result.current.growPayload.city).toBe('Jacksonville');
    expect(result.current.exploreOpen).toBe(true);

    await act(async () => {
      await result.current.handleStagePlan();
    });
    expect(result.current.exploreOpen).toBe(false);
    expect(onQueueCommand).not.toHaveBeenCalled();
  });
});

describe('useMonumentCommand asleep fleet status copy', () => {
  beforeEach(() => {
    getFleetOsSession.mockReset();
    getFleetOsSession.mockResolvedValue({ authenticated: true, teslaConnected: true });
  });

  it('does not call a sleeping Tesla active now or down', async () => {
    const asleepFleet = [{
      vin: '5YJ3E1EA7NF000001',
      id: 'tesla-11',
      isReal: true,
      display_name: 'OCE',
      name: 'OCE',
      state: 'asleep',
      status: 'ASLEEP',
      city: 'Lake Alfred',
      battery: 61,
    }];

    const { result } = renderHook(() => useMonumentCommand({
      fleet: asleepFleet,
      realFleet: asleepFleet,
      realSyncStatus: { state: 'success' },
    }));

    await waitFor(() => {
      expect(fleetPage(result).hero.subline).toBe('1 asleep · Lake Alfred');
    });

    expect(fleetPage(result).hero.amount).toBe('0/1');
    expect(fleetPage(result).hero.subline).not.toMatch(/active now/i);
    expect(result.current.strip.down.value).toBe('0');
    expect(result.current.strip.asleep.value).toBe('1');
  });
});

describe('useMonumentCommand one-tap wake and sync', () => {
  const asleepFleet = [{
    vin: '5YJ3E1EA7NF000001',
    id: 'tesla-11',
    isReal: true,
    display_name: 'Cybercab',
    name: 'Cybercab',
    state: 'asleep',
    status: 'ASLEEP',
    battery: 61,
  }];

  beforeEach(() => {
    getFleetOsSession.mockReset();
    startTeslaOAuth.mockClear();
    wakeAndSyncTeslaVehicle.mockReset();
    getFleetOsSession.mockResolvedValue({ authenticated: true, teslaConnected: true });
  });

  it('completes wake and sync from a single confirm without a second tap', async () => {
    let finishWake;
    wakeAndSyncTeslaVehicle.mockImplementation((_vehicle, options) => new Promise((resolve) => {
      options.onProgress?.('Waking Tesla…');
      finishWake = () => {
        options.onProgress?.('Syncing telemetry…');
        resolve({ ok: true, vehicle: { ...asleepFleet[0], state: 'online' } });
      };
    }));

    const onSync = vi.fn(async () => asleepFleet);
    const { result } = renderHook(() => useMonumentCommand({
      fleet: asleepFleet,
      realFleet: asleepFleet,
      realSyncStatus: { state: 'success' },
      onSync,
    }));

    await waitFor(() => {
      expect(fleetPage(result).footer.doItLabel).toBe('Wake & sync');
    });

    act(() => {
      fleetPage(result).footer.onDoItOverride();
    });
    expect(result.current.wakeConfirmOpen).toBe(true);

    let wakePromise;
    act(() => {
      wakePromise = result.current.handleWakeConfirm();
    });

    await waitFor(() => {
      expect(result.current.wakingFleet).toBe(true);
      expect(result.current.wakeProgress).toBe('Waking Tesla…');
    });

    await act(async () => {
      await result.current.handleWakeConfirm();
    });
    expect(wakeAndSyncTeslaVehicle).toHaveBeenCalledTimes(1);

    await act(async () => {
      finishWake();
      await wakePromise;
    });

    expect(result.current.wakingFleet).toBe(false);
    expect(result.current.wakeConfirmOpen).toBe(false);
    expect(wakeAndSyncTeslaVehicle).toHaveBeenCalledTimes(1);
  });

  it('shows a helpful timeout message when the retry window is exhausted', async () => {
    const timeout = new Error('Tesla did not come online in time. Keep the car in coverage, wait a few seconds, then tap Wake & sync again.');
    timeout.code = 'TESLA_WAKE_TIMEOUT';
    wakeAndSyncTeslaVehicle.mockRejectedValue(timeout);

    const { result } = renderHook(() => useMonumentCommand({
      fleet: asleepFleet,
      realFleet: asleepFleet,
      realSyncStatus: { state: 'success' },
      onSync: vi.fn(),
    }));

    await waitFor(() => {
      expect(result.current.teslaAccountConnected).toBe(true);
    });

    act(() => {
      result.current.requestWake(asleepFleet[0]);
    });

    await act(async () => {
      await result.current.handleWakeConfirm();
    });

    expect(result.current.wakingFleet).toBe(false);
    expect(fleetPage(result).footer.line).toMatch(/did not come online in time/i);
  });
});

describe('useMonumentCommand Today Sync now wake and sync', () => {
  const asleepFleet = [{
    vin: '5YJ3E1EA7NF000001',
    id: 'tesla-11',
    isReal: true,
    display_name: 'OCE',
    name: 'OCE',
    state: 'asleep',
    status: 'ASLEEP',
    battery: 60,
    telemetryCached: true,
    telemetrySource: 'cached',
  }];

  beforeEach(() => {
    getFleetOsSession.mockReset();
    startTeslaOAuth.mockClear();
    wakeAndSyncTeslaVehicle.mockReset();
    getFleetOsSession.mockResolvedValue({ authenticated: true, teslaConnected: true });
  });

  it('wakes a sleeping cached car from Today Sync now and reports progress', async () => {
    let finishWake;
    wakeAndSyncTeslaVehicle.mockImplementation((_vehicle, options) => new Promise((resolve) => {
      options.onProgress?.('Waking Tesla…');
      finishWake = () => {
        options.onProgress?.('Syncing telemetry…');
        resolve({ ok: true, vehicle: { ...asleepFleet[0], state: 'online', telemetryCached: false } });
      };
    }));

    const onSync = vi.fn(async () => asleepFleet);
    const { result } = renderHook(() => useMonumentCommand({
      fleet: asleepFleet,
      realFleet: asleepFleet,
      realSyncStatus: { state: 'success' },
      onSync,
    }));

    await waitFor(() => {
      expect(result.current.teslaAccountConnected).toBe(true);
    });

    let syncPromise;
    act(() => {
      syncPromise = result.current.syncTodayVehicle(asleepFleet[0]);
    });

    await waitFor(() => {
      expect(result.current.todaySyncing).toBe(true);
      expect(result.current.todaySyncProgress).toBe('Waking Tesla…');
    });
    expect(wakeAndSyncTeslaVehicle).toHaveBeenCalledTimes(1);

    await act(async () => {
      finishWake();
      await syncPromise;
    });

    expect(result.current.todaySyncing).toBe(false);
    expect(result.current.todaySyncProgress).toBe('Synced just now');
    expect(result.current.todaySyncError).toBe('');
  });

  it('shows a plain-English error when Today Sync now cannot wake the car', async () => {
    const timeout = new Error('Tesla did not come online in time.');
    timeout.code = 'TESLA_WAKE_TIMEOUT';
    wakeAndSyncTeslaVehicle.mockRejectedValue(timeout);

    const { result } = renderHook(() => useMonumentCommand({
      fleet: asleepFleet,
      realFleet: asleepFleet,
      realSyncStatus: { state: 'success' },
      onSync: vi.fn(),
    }));

    await waitFor(() => {
      expect(result.current.teslaAccountConnected).toBe(true);
    });

    await act(async () => {
      await result.current.syncTodayVehicle(asleepFleet[0]);
    });

    expect(result.current.todaySyncing).toBe(false);
    expect(result.current.todaySyncError).toMatch(/tap Sync now again/i);
  });
});
