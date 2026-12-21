import { describe, expect, it } from 'vitest';
import {
  isCachedTeslaTelemetry,
  teslaTelemetryFreshnessCopy,
  teslaTelemetrySourceLabel,
} from './teslaTelemetrySource';

describe('Tesla telemetry source labels', () => {
  it('distinguishes cached last-known state from live awake telemetry', () => {
    expect(teslaTelemetrySourceLabel({ isReal: true, telemetrySource: 'cached' })).toBe('Last known · cached');
    expect(teslaTelemetrySourceLabel({ isReal: true, telemetrySource: 'live', state: 'online' })).toBe('Live Tesla');
    expect(isCachedTeslaTelemetry({ telemetryCached: true })).toBe(true);
    expect(teslaTelemetryFreshnessCopy({ telemetrySource: 'cached' })).toMatch(/not woken/i);
  });
});
