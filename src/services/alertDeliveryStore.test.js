import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  alertDeliveryStorageKey,
  defaultAlertDeliveryState,
  isValidDeliveryEmail,
  patchAlertDeliveryState,
  readAlertDeliveryState,
  recordAlertDeliverySent,
} from './alertDeliveryStore';

describe('alert delivery preference persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('starts with email alerts off so signed-out preview still works', () => {
    expect(readAlertDeliveryState('local')).toEqual(defaultAlertDeliveryState());
    expect(readAlertDeliveryState('local').emailEnabled).toBe(false);
  });

  it('saves delivery prefs per user and reloads them from localStorage', () => {
    patchAlertDeliveryState('user-1', {
      emailEnabled: true,
      deliveryEmail: 'owner@example.com',
      carExceptions: false,
      quietHours: { enabled: true, start: '21:30', end: '06:15' },
    });

    const stored = JSON.parse(window.localStorage.getItem(alertDeliveryStorageKey('user-1')));
    expect(stored.emailEnabled).toBe(true);
    expect(stored.deliveryEmail).toBe('owner@example.com');
    expect(readAlertDeliveryState('user-1').quietHours).toEqual({
      enabled: true,
      start: '21:30',
      end: '06:15',
    });
    expect(readAlertDeliveryState('local').emailEnabled).toBe(false);
  });

  it('records sent keys without dropping the rest of the prefs', () => {
    patchAlertDeliveryState('local', { emailEnabled: true, deliveryEmail: 'owner@example.com' });
    recordAlertDeliverySent('local', ['brief:orlando-hub', 'car:vin:battery:2026-12-24']);
    expect(readAlertDeliveryState('local').sentKeys).toEqual([
      'brief:orlando-hub',
      'car:vin:battery:2026-12-24',
    ]);
    expect(readAlertDeliveryState('local').emailEnabled).toBe(true);
  });

  it('rejects broken stored JSON and invalid emails', () => {
    window.localStorage.setItem(alertDeliveryStorageKey('local'), '{not json');
    expect(readAlertDeliveryState('local')).toEqual(defaultAlertDeliveryState());
    expect(isValidDeliveryEmail('owner@example.com')).toBe(true);
    expect(isValidDeliveryEmail('not-an-email')).toBe(false);
  });
});
