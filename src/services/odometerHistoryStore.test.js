import { beforeEach, describe, expect, it } from 'vitest';
import {
  monthlyMilesFromHistory,
  readOdometerHistory,
  recordOdometerReading,
} from './odometerHistoryStore';

describe('odometer history', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('derives monthly miles from Tesla odometer deltas and never invents a first reading', () => {
    expect(monthlyMilesFromHistory('VIN1', { monthKey: '2026-12' })).toBeNull();
    recordOdometerReading('VIN1', 12000, '2026-11-30T12:00:00.000Z');
    recordOdometerReading('VIN1', 12840, '2026-12-20T12:00:00.000Z');
    expect(monthlyMilesFromHistory('VIN1', {
      monthKey: '2026-12',
      history: readOdometerHistory(),
    })).toBe(840);
  });
});
