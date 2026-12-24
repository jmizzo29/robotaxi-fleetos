import { describe, expect, it } from 'vitest';
import {
  nearestKnownTown,
  parseGeoRegion,
  parseMapboxTown,
  parseNominatimTown,
  resolveLocalTown,
  resolveLocalTownSync,
  reverseGeocodeFromApi,
  townMatchesOrigin,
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

  it('rejects IP geolocation payloads when reverse-geocoding car coordinates', async () => {
    const town = await reverseGeocodeFromApi(28.0947, -81.7234, async () => ({
      ok: true,
      json: async () => ({
        source: 'vercel-ip',
        region: 'Miami Beach, FL',
        town: { label: 'Miami Beach, FL', name: 'Miami Beach', state: 'FL', source: 'vercel-ip' },
      }),
    }));
    expect(town).toBeNull();
  });

  it('discards a reverse-geocoded town that is nowhere near the car', async () => {
    expect(townMatchesOrigin(
      { label: 'Miami Beach, FL', latitude: 25.79065, longitude: -80.13005 },
      28.0947,
      -81.7234,
    )).toBe(false);

    const town = await resolveLocalTown({
      latitude: 28.0947,
      longitude: -81.7234,
      mapboxToken: null,
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({
          source: 'vercel-ip',
          town: { label: 'Miami Beach, FL', latitude: 25.79065, longitude: -80.13005 },
        }),
      }),
    });
    expect(town.label).toBe('Lake Alfred, FL');
  });
});
