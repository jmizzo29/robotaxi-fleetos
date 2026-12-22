import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TESLA_CONNECT_COPY, TESLA_NOT_CONNECTED_API_MESSAGE } from '../utils/teslaConnectState';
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
}));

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
