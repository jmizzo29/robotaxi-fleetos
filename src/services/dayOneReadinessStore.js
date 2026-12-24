/**
 * Day 1 Ready checklist checks and personal notes.
 * Same pattern as other owner inputs (localStorage + a window event).
 * Tesla tokens never live here.
 */

import { DAY_ONE_ITEM_IDS, sanitizeDayOneNote } from '../utils/dayOneReadiness';

export const DAY_ONE_READINESS_KEY = 'ownerfleet_day_one_readiness_v1';
export const DAY_ONE_READINESS_EVENT = 'ownerfleet-day-one-readiness';

const MANUAL_IDS = DAY_ONE_ITEM_IDS.filter((id) => id !== 'costs');

function emptyFlags() {
  return Object.fromEntries(MANUAL_IDS.map((id) => [id, false]));
}

function emptyNotes() {
  return Object.fromEntries(DAY_ONE_ITEM_IDS.map((id) => [id, '']));
}

export function defaultDayOneReadinessState() {
  return {
    checked: emptyFlags(),
    notes: emptyNotes(),
  };
}

export function normalizeDayOneReadinessState(input) {
  const base = defaultDayOneReadinessState();
  if (!input || typeof input !== 'object') return base;
  const checked = { ...base.checked };
  const notes = { ...base.notes };
  for (const id of MANUAL_IDS) {
    checked[id] = input.checked?.[id] === true;
  }
  for (const id of DAY_ONE_ITEM_IDS) {
    notes[id] = sanitizeDayOneNote(input.notes?.[id]);
  }
  return { checked, notes };
}

export function readDayOneReadinessState() {
  if (typeof window === 'undefined') return defaultDayOneReadinessState();
  try {
    return normalizeDayOneReadinessState(
      JSON.parse(window.localStorage.getItem(DAY_ONE_READINESS_KEY) || 'null'),
    );
  } catch {
    return defaultDayOneReadinessState();
  }
}

function writeDayOneReadinessState(next) {
  const normalized = normalizeDayOneReadinessState(next);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(DAY_ONE_READINESS_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new Event(DAY_ONE_READINESS_EVENT));
  }
  return normalized;
}

export function setDayOneItemChecked(itemId, checked) {
  if (!MANUAL_IDS.includes(itemId)) return readDayOneReadinessState();
  const current = readDayOneReadinessState();
  return writeDayOneReadinessState({
    ...current,
    checked: { ...current.checked, [itemId]: checked === true },
  });
}

export function toggleDayOneItemChecked(itemId) {
  const current = readDayOneReadinessState();
  return setDayOneItemChecked(itemId, current.checked[itemId] !== true);
}

export function setDayOneItemNote(itemId, note) {
  if (!DAY_ONE_ITEM_IDS.includes(itemId)) return readDayOneReadinessState();
  const current = readDayOneReadinessState();
  return writeDayOneReadinessState({
    ...current,
    notes: { ...current.notes, [itemId]: sanitizeDayOneNote(note) },
  });
}
