import { describe, expect, it } from 'vitest';
import { closestSuperchargers } from './superchargers';
import { VERIFIED_SUPERCHARGERS } from '../data/verifiedSuperchargers';
import { getMapViewState } from './mapTruthUtils';
import { fitPointsView, localFitPoints } from './mapViewport';

const car = { latitude: 28.0947, longitude: -81.7234 };

describe('local map viewport', () => {
  it('zooms a single car out to a local radius instead of an empty close-up', () => {
    const view = getMapViewState([car], { mock: false });
    expect(view.latitude).toBeCloseTo(28.0947);
    expect(view.longitude).toBeCloseTo(-81.7234);
    expect(view.zoom).toBeLessThan(11.5);
    expect(view.zoom).toBeGreaterThan(9);
  });

  it('frames the car together with nearby Superchargers', () => {
    const chargers = closestSuperchargers(car, VERIFIED_SUPERCHARGERS, { limit: 5, radiusMiles: 25 });
    const points = localFitPoints([car], chargers);
    expect(points.length).toBeGreaterThan(1);
    const view = fitPointsView(points);
    expect(view.zoom).toBeLessThan(11);
    expect(view.latitude).toBeGreaterThan(27.9);
    expect(view.latitude).toBeLessThan(28.3);
  });
});
