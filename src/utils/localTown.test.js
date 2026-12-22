import { describe, expect, it } from 'vitest';
import {
  nearestKnownTown,
  parseGeoRegion,
  parseMapboxTown,
  parseNominatimTown,
  resolveLocalTownSync,
} from './localTown';

const LAKE_ALFRED = { latitude: 28.0947, longitude: -81.7234 };

describe('local town resolution', () => {
  it('resolves Lake Alfred GPS to Lake Alfred, FL rather than Orlando', () => {
    const town = nearestKnownTown(LAKE_ALFRED.latitude, LAKE_ALFRED.longitude);
    expect(town.label).toBe('Lake Alfred, FL');
    expect(town.label).not.toMatch(/orlando/i);

    const resolved = resolveLocalTownSync({
      ...LAKE_ALFRED,
      vehicle: { city: 'Orlando' },
      geoRegion: 'Lake Alfred, FL',
    });
    expect(resolved.label).toBe('Lake Alfred, FL');
  });

  it('parses Mapbox, Nominatim, and geo-region town labels', () => {
    expect(parseMapboxTown({
      features: [{
        place_type: ['place'],
        text: 'Lake Alfred',
        context: [{ id: 'region.1', short_code: 'US-FL', text: 'Florida' }],
      }],
    }).label).toBe('Lake Alfred, FL');

    expect(parseNominatimTown({
      address: { town: 'Lake Alfred', state: 'Florida' },
    }).label).toBe('Lake Alfred, FL');

    expect(parseGeoRegion('Lake Alfred, FL').label).toBe('Lake Alfred, FL');
  });
});
