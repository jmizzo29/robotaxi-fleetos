import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DAY_ONE_READINESS_KEY,
  defaultDayOneReadinessState,
  readDayOneReadinessState,
  setDayOneItemChecked,
  setDayOneItemNote,
  toggleDayOneItemChecked,
} from './dayOneReadinessStore';

describe('Day 1 readiness persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('starts empty so preview still works signed out', () => {
    expect(readDayOneReadinessState()).toEqual(defaultDayOneReadinessState());
  });

  it('saves checks and notes and reloads them from localStorage', () => {
    setDayOneItemChecked('insurance', true);
    setDayOneItemNote('insurance', 'Call Maria at the broker');
    toggleDayOneItemChecked('charging');

    const stored = JSON.parse(window.localStorage.getItem(DAY_ONE_READINESS_KEY));
    expect(stored.checked.insurance).toBe(true);
    expect(stored.checked.charging).toBe(true);
    expect(stored.notes.insurance).toBe('Call Maria at the broker');
    expect(readDayOneReadinessState().checked.entity).toBe(false);
  });

  it('ignores a manual check on the auto cost item', () => {
    setDayOneItemChecked('costs', true);
    expect(readDayOneReadinessState().checked.costs).toBeUndefined();
    expect(window.localStorage.getItem(DAY_ONE_READINESS_KEY)).toBeNull();
  });
});
