import { describe, expect, it } from 'vitest';
import {
  TESLA_CONNECT_COPY,
  TESLA_NOT_CONNECTED_API_MESSAGE,
  getFleetMonumentStatusCopy,
  isTeslaNotConnectedSync,
  needsTeslaConnect,
} from './teslaConnectState';

describe('needsTeslaConnect', () => {
  it('treats a signed-in account without Tesla as disconnected', () => {
    expect(needsTeslaConnect({
      realFleet: [],
      realSyncStatus: { state: 'idle' },
      teslaAccountConnected: false,
    })).toBe(true);
  });

  it('detects the telemetry API not-connected error even before session loads', () => {
    expect(isTeslaNotConnectedSync({
      state: 'error',
      message: TESLA_NOT_CONNECTED_API_MESSAGE,
    })).toBe(true);
    expect(needsTeslaConnect({
      realFleet: [],
      realSyncStatus: {
        state: 'error',
        code: 'TESLA_NOT_CONNECTED',
        message: TESLA_NOT_CONNECTED_API_MESSAGE,
      },
    })).toBe(true);
  });

  it('does not ask to connect when Tesla is already linked', () => {
    expect(needsTeslaConnect({
      realFleet: [],
      realSyncStatus: { state: 'error', message: 'No Tesla vehicles returned from the telemetry API.' },
      teslaAccountConnected: true,
    })).toBe(false);
    expect(needsTeslaConnect({
      realFleet: [{ vin: '5YJ3' }],
      teslaAccountConnected: false,
    })).toBe(false);
  });
});

describe('getFleetMonumentStatusCopy', () => {
  it('shows one connect prompt and a Connect Tesla CTA when Tesla is disconnected', () => {
    const copy = getFleetMonumentStatusCopy({
      realFleet: [],
      realSyncStatus: {
        state: 'error',
        message: TESLA_NOT_CONNECTED_API_MESSAGE,
      },
      teslaAccountConnected: false,
    });

    expect(copy.action).toBe('connect');
    expect(copy.doItLabel).toBe('Connect Tesla');
    expect(copy.footerLine).toBe(TESLA_CONNECT_COPY);
    expect(copy.heroSubline).toBe('no vehicles yet');
    expect(copy.heroSubline).not.toBe(copy.footerLine);
    expect(copy.footerLine).not.toMatch(/OwnerFleet user before syncing telemetry/);
  });

  it('keeps Sync Tesla when the account is linked but the fleet is empty', () => {
    const copy = getFleetMonumentStatusCopy({
      realFleet: [],
      realSyncStatus: { state: 'idle' },
      teslaAccountConnected: true,
    });
    expect(copy.action).toBe('sync');
    expect(copy.doItLabel).toBe('Sync Tesla');
  });

  it('uses Sync Tesla instead of Do it when the fleet is healthy', () => {
    const copy = getFleetMonumentStatusCopy({
      realFleet: [{ vin: '5YJ3', name: 'Cybercab' }],
      realSyncStatus: { state: 'success' },
      teslaAccountConnected: true,
      offline: 0,
    });
    expect(copy.footerLine).toBe('Fleet healthy.');
    expect(copy.doItLabel).toBe('Sync Tesla');
    expect(copy.doItLabel).not.toBe('Do it');
    expect(copy.action).toBe('sync');
  });
});
