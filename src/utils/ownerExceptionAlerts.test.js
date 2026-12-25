import { beforeEach, describe, expect, it } from 'vitest';
import {
  defaultExceptionRulesState,
  patchExceptionRules,
  readExceptionRulesState,
  recordVehicleCleaned,
} from '../services/ownerExceptionRulesStore';
import {
  evaluateCleaningOverdue,
  evaluateFleetExceptions,
  evaluateLowBatteryUnplugged,
  evaluateLowTirePressure,
  evaluateSoftwareUpdateReady,
  evaluateStaleSync,
} from './ownerExceptionAlerts';

const NOW = new Date('2026-12-22T15:00:00.000Z');

function vehicle(overrides = {}) {
  return {
    vin: '5YJ3E1EA7NF000001',
    name: 'Cybercab',
    battery: 18,
    chargingState: 'Disconnected',
    status: 'PARKED',
    state: 'online',
    odometer: 1200,
    syncedAt: '2026-12-22T14:10:00.000Z',
    isReal: true,
    ...overrides,
  };
}

describe('owner exception alerts', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('triggers low battery while unplugged and stays quiet when plugged in', () => {
    expect(evaluateLowBatteryUnplugged(vehicle({ battery: 18, chargingState: 'Disconnected' }))).toMatchObject({
      kind: 'battery',
      actionLabel: 'Sync now',
    });
    expect(evaluateLowBatteryUnplugged(vehicle({ battery: 18, chargingState: 'Charging' }))).toBeNull();
    expect(evaluateLowBatteryUnplugged(vehicle({ battery: 18, chargingState: 'Complete' }))).toBeNull();
    expect(evaluateLowBatteryUnplugged(vehicle({ battery: 42, chargingState: 'Disconnected' }))).toBeNull();
  });

  it('triggers cleaning when overdue by miles or days and clears after Mark cleaned', () => {
    const rules = defaultExceptionRulesState().rules;
    const staleClean = { cleanedAt: '2026-12-01T15:00:00.000Z', odometer: 900 };
    expect(evaluateCleaningOverdue(vehicle({ odometer: 1200 }), staleClean, rules, NOW)).toMatchObject({
      kind: 'cleaning',
      actionLabel: 'Log cleaned',
    });
    expect(evaluateCleaningOverdue(
      vehicle({ odometer: 980 }),
      { cleanedAt: '2026-12-20T15:00:00.000Z', odometer: 970 },
      rules,
      NOW,
    )).toBeNull();

    recordVehicleCleaned('owner-1', '5YJ3E1EA7NF000001', {
      odometer: 1200,
      cleanedAt: NOW.toISOString(),
    });
    const stored = readExceptionRulesState('owner-1');
    expect(evaluateCleaningOverdue(
      vehicle({ odometer: 1200 }),
      stored.cleaning['5YJ3E1EA7NF000001'],
      stored.rules,
      NOW,
    )).toBeNull();
  });

  it('triggers stale sync after 12 hours or when asleep with low battery', () => {
    expect(evaluateStaleSync(
      vehicle({ syncedAt: '2026-12-22T08:00:00.000Z' }),
      defaultExceptionRulesState().rules,
      NOW,
    )).toBeNull();
    expect(evaluateStaleSync(
      vehicle({ syncedAt: '2026-12-21T02:00:00.000Z' }),
      defaultExceptionRulesState().rules,
      NOW,
    )).toMatchObject({ kind: 'stale', actionLabel: 'Sync now' });
    expect(evaluateStaleSync(
      vehicle({
        status: 'ASLEEP',
        state: 'asleep',
        battery: 12,
        chargingState: 'Disconnected',
        telemetryCached: true,
        syncedAt: '2026-12-22T14:40:00.000Z',
      }),
      defaultExceptionRulesState().rules,
      NOW,
    )).toMatchObject({ kind: 'stale' });
  });

  it('persists a custom battery threshold per user', () => {
    patchExceptionRules('owner-a', { rules: { batteryLowPercent: 30 } });
    patchExceptionRules('owner-b', { rules: { batteryLowPercent: 15 } });

    expect(readExceptionRulesState('owner-a').rules.batteryLowPercent).toBe(30);
    expect(readExceptionRulesState('owner-b').rules.batteryLowPercent).toBe(15);

    const alerts = evaluateFleetExceptions(
      [vehicle({ battery: 25, chargingState: 'Disconnected' })],
      { rules: readExceptionRulesState('owner-a').rules, now: NOW },
    );
    expect(alerts.some((alert) => alert.kind === 'battery')).toBe(true);

    const quiet = evaluateFleetExceptions(
      [vehicle({ battery: 25, chargingState: 'Disconnected' })],
      { rules: readExceptionRulesState('owner-b').rules, now: NOW },
    );
    expect(quiet.some((alert) => alert.kind === 'battery')).toBe(false);
  });

  it('raises a named low-tire alert from Tesla TPMS and stays quiet when tires are healthy', () => {
    expect(evaluateLowTirePressure(vehicle({
      vehicle_state: {
        tpms_pressure_rl: 2.3,
        tpms_pressure_fl: 2.9,
        tpms_pressure_fr: 2.9,
        tpms_pressure_rr: 2.9,
      },
    }))).toMatchObject({
      kind: 'tires',
      title: expect.stringMatching(/Rear left tire low \(33 PSI\)/),
    });
    expect(evaluateLowTirePressure(vehicle({
      tpms: {
        fl: { psi: 42 },
        fr: { psi: 42 },
        rl: { psi: 41 },
        rr: { psi: 41 },
      },
    }))).toBeNull();
    expect(evaluateLowTirePressure(vehicle({}))).toBeNull();
  });

  it('raises a subtle software-update notice only when Tesla reports available or scheduled', () => {
    expect(evaluateSoftwareUpdateReady(vehicle({
      softwareUpdate: { status: 'available', version: '2026.44.1' },
    }))).toMatchObject({
      kind: 'software',
      tone: 'notice',
      title: expect.stringMatching(/2026\.44\.1/),
    });
    expect(evaluateSoftwareUpdateReady(vehicle({
      vehicle_state: { software_update: { status: 'scheduled', version: '2026.44.2' } },
    }))).toMatchObject({ kind: 'software' });
    expect(evaluateSoftwareUpdateReady(vehicle({
      softwareUpdate: { status: '', version: '' },
    }))).toBeNull();
  });
});
