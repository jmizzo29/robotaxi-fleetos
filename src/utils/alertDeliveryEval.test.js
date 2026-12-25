import { describe, expect, it } from 'vitest';
import {
  evaluateAlertDelivery,
  evaluateUnpluggedOvernight,
  isWithinQuietHours,
  ownerBriefMatchesHome,
} from './alertDeliveryEval';

const DAY = new Date('2026-12-24T16:00:00.000Z');
const NIGHT = new Date('2026-12-25T04:30:00.000Z'); // 11:30 PM EST

function vehicle(overrides = {}) {
  return {
    vin: '5YJ3E1EA7NF000001',
    name: 'Night Shift',
    battery: 18,
    chargingState: 'Disconnected',
    status: 'PARKED',
    state: 'online',
    syncedAt: '2026-12-24T15:10:00.000Z',
    ...overrides,
  };
}

const enabledPrefs = {
  emailEnabled: true,
  deliveryEmail: 'owner@example.com',
  carExceptions: true,
  homeCityUpdates: true,
  quietHours: { enabled: false, start: '22:00', end: '07:00' },
};

describe('alert delivery evaluation', () => {
  it('fires a low-battery unplugged car alert using the owner threshold', () => {
    const result = evaluateAlertDelivery({
      vehicles: [vehicle({ battery: 18 })],
      prefs: enabledPrefs,
      rules: { batteryLowPercent: 20, staleSyncHours: 12 },
      now: DAY,
      timeZone: 'America/New_York',
    });

    expect(result.alerts.some((alert) => alert.kind === 'battery')).toBe(true);
    expect(result.alerts.find((alert) => alert.kind === 'battery').title).toMatch(/18% and unplugged/);
  });

  it('stays quiet when the car is plugged in above the line', () => {
    const result = evaluateAlertDelivery({
      vehicles: [vehicle({ battery: 64, chargingState: 'Charging' })],
      prefs: enabledPrefs,
      now: DAY,
      timeZone: 'America/New_York',
    });

    expect(result.alerts.filter((alert) => alert.type === 'car')).toHaveLength(0);
  });

  it('flags an unplugged car overnight and an offline stale sync', () => {
    expect(evaluateUnpluggedOvernight(vehicle({ chargingState: 'Disconnected' }), {
      now: NIGHT,
      timeZone: 'America/New_York',
    })).toMatchObject({ kind: 'overnight' });

    const result = evaluateAlertDelivery({
      vehicles: [vehicle({
        battery: 58,
        chargingState: 'Stopped',
        state: 'offline',
        status: 'OFFLINE',
        syncedAt: '2026-12-23T20:00:00.000Z',
      })],
      prefs: enabledPrefs,
      rules: { batteryLowPercent: 20, staleSyncHours: 12 },
      now: DAY,
      timeZone: 'America/New_York',
    });

    expect(result.alerts.some((alert) => alert.kind === 'stale')).toBe(true);
  });

  it('matches Owner Brief items to Home City or state and ignores National', () => {
    expect(ownerBriefMatchesHome({ city: 'Orlando' }, 'orlando')).toBe(true);
    expect(ownerBriefMatchesHome({ city: 'Florida' }, 'orlando')).toBe(true);
    expect(ownerBriefMatchesHome({ city: 'Tampa' }, 'orlando')).toBe(false);
    expect(ownerBriefMatchesHome({ city: 'Texas' }, 'austin')).toBe(true);
    expect(ownerBriefMatchesHome({ city: 'National' }, 'orlando')).toBe(false);

    const result = evaluateAlertDelivery({
      vehicles: [],
      briefItems: [
        { id: 'orlando-hub', city: 'Orlando', title: 'Orlando hub permit', summary: 'Permit on file.' },
        { id: 'florida-note', city: 'Florida', title: 'Florida Robotaxi note', summary: 'Statewide note.' },
        { id: 'national', city: 'National', title: 'National miles', summary: 'Nationwide.' },
        { id: 'austin-zone', city: 'Austin', title: 'Austin zone', summary: 'Austin only.' },
      ],
      prefs: enabledPrefs,
      homeCity: 'orlando',
      now: DAY,
    });

    expect(result.alerts.map((alert) => alert.briefId)).toEqual(['orlando-hub', 'florida-note']);
  });

  it('holds alerts during quiet hours and does not treat held alerts as sent', () => {
    expect(isWithinQuietHours(NIGHT, { enabled: true, start: '22:00', end: '07:00' }, 'America/New_York')).toBe(true);
    expect(isWithinQuietHours(DAY, { enabled: true, start: '22:00', end: '07:00' }, 'America/New_York')).toBe(false);

    const result = evaluateAlertDelivery({
      vehicles: [vehicle({ battery: 12 })],
      prefs: {
        ...enabledPrefs,
        quietHours: { enabled: true, start: '22:00', end: '07:00' },
      },
      now: NIGHT,
      timeZone: 'America/New_York',
    });

    expect(result.quietHoursActive).toBe(true);
    expect(result.alerts).toHaveLength(0);
    expect(result.suppressed.some((alert) => alert.reason === 'quiet_hours')).toBe(true);
  });

  it('deduplicates alerts that already have a sent key', () => {
    const first = evaluateAlertDelivery({
      vehicles: [vehicle({ battery: 12 })],
      briefItems: [{ id: 'orlando-hub', city: 'Orlando', title: 'Orlando hub permit', summary: 'Permit on file.' }],
      prefs: enabledPrefs,
      homeCity: 'orlando',
      now: DAY,
      timeZone: 'America/New_York',
    });
    expect(first.alerts.length).toBeGreaterThan(0);

    const second = evaluateAlertDelivery({
      vehicles: [vehicle({ battery: 12 })],
      briefItems: [{ id: 'orlando-hub', city: 'Orlando', title: 'Orlando hub permit', summary: 'Permit on file.' }],
      prefs: enabledPrefs,
      homeCity: 'orlando',
      now: DAY,
      timeZone: 'America/New_York',
      sentKeys: first.alerts.map((alert) => alert.key),
    });

    expect(second.alerts).toHaveLength(0);
    expect(second.suppressed.every((alert) => alert.reason === 'duplicate')).toBe(true);
  });

  it('emails low tire pressure and software-update notices from last Tesla readings', () => {
    const tires = evaluateAlertDelivery({
      vehicles: [vehicle({
        battery: 64,
        chargingState: 'Charging',
        vehicle_state: { tpms_pressure_rl: 2.3, tpms_soft_warning_rl: true },
      })],
      prefs: enabledPrefs,
      now: DAY,
      timeZone: 'America/New_York',
    });
    expect(tires.alerts.some((alert) => alert.kind === 'tires')).toBe(true);
    expect(tires.alerts.find((alert) => alert.kind === 'tires').title).toMatch(/Rear left tire low \(33 PSI\)/);

    const software = evaluateAlertDelivery({
      vehicles: [vehicle({
        battery: 64,
        chargingState: 'Charging',
        softwareUpdate: { status: 'available', version: '2026.44.1' },
      })],
      prefs: enabledPrefs,
      now: DAY,
      timeZone: 'America/New_York',
    });
    expect(software.alerts.some((alert) => alert.kind === 'software')).toBe(true);
  });

  it('does not evaluate email alerts when delivery is turned off', () => {
    const result = evaluateAlertDelivery({
      vehicles: [vehicle({ battery: 12 })],
      briefItems: [{ id: 'orlando-hub', city: 'Orlando', title: 'Orlando hub permit', summary: 'Permit on file.' }],
      prefs: { ...enabledPrefs, emailEnabled: false },
      homeCity: 'orlando',
      now: DAY,
    });
    expect(result.alerts).toHaveLength(0);
  });
});
