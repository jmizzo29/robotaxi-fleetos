import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import useLocalMapContext from './useLocalMapContext';

const lakeAlfredCar = {
  id: 'tesla-1',
  isReal: true,
  status: 'ASLEEP',
  latitude: 28.0947,
  longitude: -81.7234,
};

function jsonResponse(payload, ok = true) {
  return Promise.resolve({
    ok,
    json: async () => payload,
  });
}

describe('useLocalMapContext', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('loads nearby Superchargers and does not stay stuck on loading', async () => {
    vi.stubGlobal('fetch', vi.fn((url) => {
      if (String(url).includes('/api/superchargers')) {
        return jsonResponse({
          source: 'supercharge.info',
          sites: [{ id: 'sci-1', name: 'Winter Haven, FL', latitude: 28.00, longitude: -81.73 }],
        });
      }
      if (String(url).includes('/api/geo')) {
        return jsonResponse({
          town: { label: 'Lake Alfred, FL', name: 'Lake Alfred', state: 'FL' },
          source: 'nominatim',
        });
      }
      return Promise.reject(new Error('offline'));
    }));

    const { result } = renderHook(() => useLocalMapContext({ vehicles: [lakeAlfredCar] }));

    await waitFor(() => {
      expect(result.current.chargersStatus).toBe('ready');
    });
    expect(result.current.chargers[0].name).toMatch(/Winter Haven/);
    expect(result.current.townLabel).toMatch(/Lake Alfred/);
  });

  it('settles Supercharger lookup on failure instead of hanging', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));

    const { result } = renderHook(() => useLocalMapContext({ vehicles: [lakeAlfredCar] }));

    await waitFor(() => {
      expect(result.current.chargersStatus).not.toBe('loading');
    });
    expect(['ready', 'empty', 'error']).toContain(result.current.chargersStatus);
    expect(result.current.chargers.length).toBeGreaterThan(0);
  });

  it('prefers asleep vehicle GPS over Miami Beach IP geolocation', async () => {
    const fetchMock = vi.fn((url) => {
      const href = String(url);
      if (href === '/api/geo' || href.startsWith('/api/geo?') === false && href.includes('/api/geo') && !href.includes('lat=')) {
        return jsonResponse({
          detected: true,
          cityId: 'miami',
          cityName: 'Miami',
          source: 'vercel-ip',
          region: 'Miami Beach, FL',
          town: { label: 'Miami Beach, FL', name: 'Miami Beach', state: 'FL', source: 'vercel-ip' },
        });
      }
      if (href.includes('/api/geo') && href.includes('lat=28.0947')) {
        return jsonResponse({
          source: 'nominatim',
          town: { label: 'Lake Alfred, FL', name: 'Lake Alfred', state: 'FL', latitude: 28.09, longitude: -81.72 },
          region: 'Lake Alfred, FL',
        });
      }
      if (href.includes('/api/superchargers')) {
        expect(href).toContain('lat=28.0947');
        expect(href).toContain('lng=-81.7234');
        return jsonResponse({ source: 'api', sites: [{ id: 'sci-1', name: 'Winter Haven, FL' }] });
      }
      return Promise.reject(new Error(`unexpected ${href}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useLocalMapContext({ vehicles: [lakeAlfredCar] }));

    await waitFor(() => {
      expect(result.current.originSource).toBe('vehicle');
      expect(result.current.townLabel).toBe('Lake Alfred, FL');
    });
    expect(result.current.nearestMarket?.id).toBe('orlando');
    expect(result.current.townLabel).not.toMatch(/Miami/i);
    expect(fetchMock.mock.calls.some(([url]) => String(url) === '/api/geo')).toBe(false);
  });

  it('falls back to IP geolocation only when no vehicle has GPS', async () => {
    vi.stubGlobal('fetch', vi.fn((url) => {
      const href = String(url);
      if (href === '/api/geo') {
        return jsonResponse({
          detected: true,
          cityId: 'miami',
          cityName: 'Miami',
          source: 'vercel-ip',
          region: 'Miami Beach, FL',
          town: { label: 'Miami Beach, FL', name: 'Miami Beach', state: 'FL' },
          latitude: 25.7907,
          longitude: -80.13,
        });
      }
      if (href.includes('/api/superchargers')) {
        return jsonResponse({ source: 'api', sites: [{ id: 'mia-1', name: 'Miami Beach, FL' }] });
      }
      if (href.includes('/api/geo?')) {
        return jsonResponse({
          source: 'nominatim',
          town: { label: 'Miami Beach, FL', name: 'Miami Beach', state: 'FL' },
        });
      }
      return Promise.reject(new Error('offline'));
    }));

    const { result } = renderHook(() => useLocalMapContext({
      vehicles: [{ id: 'tesla-1', isReal: true, status: 'ASLEEP' }],
    }));

    await waitFor(() => {
      expect(result.current.originSource).toBe('ip');
      expect(result.current.townLabel).toMatch(/Miami Beach/);
    });
    expect(result.current.nearestMarket?.id).toBe('miami');
  });

  it('prefers saved Home City over Miami IP geo and still loads Superchargers', async () => {
    const fetchMock = vi.fn((url) => {
      const href = String(url);
      if (href === '/api/geo') {
        return jsonResponse({
          detected: true,
          cityId: 'miami',
          cityName: 'Miami',
          source: 'vercel-ip',
          region: 'Miami, FL',
          town: { label: 'Miami, FL', name: 'Miami', state: 'FL' },
        });
      }
      if (href.includes('/api/superchargers')) {
        expect(href).toContain('lat=28.5383');
        expect(href).toContain('lng=-81.3792');
        return jsonResponse({
          source: 'api',
          sites: [{ id: 'orl-1', name: 'Orlando, FL', latitude: 28.54, longitude: -81.38 }],
        });
      }
      if (href.includes('/api/geo?')) {
        return jsonResponse({
          source: 'nominatim',
          town: { label: 'Orlando, FL', name: 'Orlando', state: 'FL' },
        });
      }
      return Promise.reject(new Error(`unexpected ${href}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useLocalMapContext({
      vehicles: [{ id: 'tesla-1', isReal: true, status: 'ASLEEP' }],
      homeCity: 'orlando',
      homeCitySaved: true,
    }));

    await waitFor(() => {
      expect(result.current.originSource).toBe('home');
      expect(result.current.chargersStatus).toBe('ready');
    });
    expect(result.current.townLabel).toMatch(/Orlando/);
    expect(result.current.nearestMarket?.id).toBe('orlando');
    expect(result.current.chargers[0].name).toMatch(/Orlando/);
    expect(fetchMock.mock.calls.some(([url]) => String(url) === '/api/geo')).toBe(false);
  });

  it('restores cached asleep GPS and looks up Superchargers at that parked location', async () => {
    const fetchMock = vi.fn((url) => {
      const href = String(url);
      if (href.includes('/api/superchargers')) {
        expect(href).toContain('lat=28.0947');
        expect(href).toContain('lng=-81.7234');
        return jsonResponse({ source: 'api', sites: [{ id: 'sci-1', name: 'Winter Haven, FL' }] });
      }
      if (href.includes('/api/geo')) {
        return jsonResponse({
          source: 'nominatim',
          town: { label: 'Lake Alfred, FL', name: 'Lake Alfred', state: 'FL' },
        });
      }
      return Promise.reject(new Error('offline'));
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useLocalMapContext({
      vehicles: [{
        ...lakeAlfredCar,
        gpsLastKnown: true,
      }],
      homeCity: 'orlando',
      homeCitySaved: true,
    }));

    await waitFor(() => {
      expect(result.current.originSource).toBe('cached');
      expect(result.current.chargersStatus).toBe('ready');
    });
    expect(result.current.townLabel).toMatch(/Lake Alfred/);
    expect(result.current.nearestMarket?.id).toBe('orlando');
  });

  it('loads Superchargers from IP city-center coords when geo returns no lat/lng', async () => {
    vi.stubGlobal('fetch', vi.fn((url) => {
      const href = String(url);
      if (href === '/api/geo') {
        return jsonResponse({
          detected: true,
          cityId: 'miami',
          cityName: 'Miami',
          source: 'vercel-ip',
          region: 'Miami, FL',
          town: { label: 'Miami, FL', name: 'Miami', state: 'FL' },
        });
      }
      if (href.includes('/api/superchargers')) {
        expect(href).toMatch(/lat=25\.7617/);
        expect(href).toMatch(/lng=-80\.1918/);
        return jsonResponse({ source: 'api', sites: [{ id: 'mia-1', name: 'Miami, FL' }] });
      }
      if (href.includes('/api/geo?')) {
        return jsonResponse({
          source: 'nominatim',
          town: { label: 'Miami, FL', name: 'Miami', state: 'FL' },
        });
      }
      return Promise.reject(new Error('offline'));
    }));

    const { result } = renderHook(() => useLocalMapContext({
      vehicles: [{ id: 'tesla-1', isReal: true, status: 'ASLEEP' }],
    }));

    await waitFor(() => {
      expect(result.current.originSource).toBe('ip');
      expect(result.current.chargersStatus).toBe('ready');
    });
    expect(result.current.chargers[0].name).toMatch(/Miami/);
  });
});
