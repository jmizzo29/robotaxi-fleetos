import { describe, expect, it } from 'vitest';
import { MARKET_CITIES } from '../data/robotaxiMarkets';
import { haversineMiles, isValidLatLng, nearestMarketCity, readLatLngPair } from './nearestCity';

const LAKE_ALFRED = { latitude: 28.0947, longitude: -81.7234 };

describe('nearestMarketCity', () => {
  it('keeps Orlando on the Home City list with the published coordinates', () => {
    expect(MARKET_CITIES.find((city) => city.id === 'orlando')).toMatchObject({
      name: 'Orlando',
      latitude: 28.5383,
      longitude: -81.3792,
    });
  });

  it('maps central Florida / Lake Alfred to Orlando, closer than Tampa or Miami', () => {
    const nearest = nearestMarketCity(LAKE_ALFRED.latitude, LAKE_ALFRED.longitude);
    const orlando = MARKET_CITIES.find((city) => city.id === 'orlando');
    const tampa = MARKET_CITIES.find((city) => city.id === 'tampa');
    const miami = MARKET_CITIES.find((city) => city.id === 'miami');

    expect(nearest?.id).toBe('orlando');
    expect(haversineMiles(LAKE_ALFRED.latitude, LAKE_ALFRED.longitude, orlando.latitude, orlando.longitude))
      .toBeLessThan(haversineMiles(LAKE_ALFRED.latitude, LAKE_ALFRED.longitude, tampa.latitude, tampa.longitude));
    expect(haversineMiles(LAKE_ALFRED.latitude, LAKE_ALFRED.longitude, orlando.latitude, orlando.longitude))
      .toBeLessThan(haversineMiles(LAKE_ALFRED.latitude, LAKE_ALFRED.longitude, miami.latitude, miami.longitude));
  });

  it('maps Tampa, Austin, and Miami coordinates to those Home Cities', () => {
    expect(nearestMarketCity(27.9506, -82.4572)?.id).toBe('tampa');
    expect(nearestMarketCity(30.2672, -97.7431)?.id).toBe('austin');
    expect(nearestMarketCity(25.7617, -80.1918)?.id).toBe('miami');
  });

  it('returns null when coordinates are missing', () => {
    expect(nearestMarketCity(undefined, undefined)).toBeNull();
    expect(nearestMarketCity('', '')).toBeNull();
    expect(nearestMarketCity('nope', -81.3)).toBeNull();
  });

  it('rejects Null Island as invalid GPS', () => {
    expect(isValidLatLng(0, 0)).toBe(false);
    expect(isValidLatLng(0.0004, 0.0002)).toBe(false);
    expect(readLatLngPair(0, 0)).toBeNull();
    expect(readLatLngPair(null, null)).toBeNull();
    expect(isValidLatLng(28.0947, -81.7234)).toBe(true);
  });
});
