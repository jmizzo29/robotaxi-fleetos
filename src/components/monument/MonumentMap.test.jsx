import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { persistVehicleGps } from '../../services/vehicleGpsCache';
import MonumentMap from './MonumentMap';

vi.mock('../../auth/FleetAuthContext', () => ({
  useFleetAuthStatus: () => ({ user: { firstName: 'Owner' } }),
}));

vi.mock('../../hooks/useOwnerOps', () => ({
  default: () => ({
    ops: { homeCity: 'orlando', spots: [] },
    update: vi.fn(),
    chooseHomeCity: vi.fn(),
  }),
}));

vi.mock('../home/CommandMapPreview', () => ({
  default: ({ superchargers = [] }) => (
    <div data-testid="command-map-preview">
      {superchargers.map((site) => (
        <span key={site.id}>{site.name}</span>
      ))}
    </div>
  ),
}));

const lakeAlfredCar = {
  id: 'tesla-1',
  vin: '5YJ3E1EA7NF000001',
  isReal: true,
  display_name: 'Night Shift',
  name: 'Night Shift',
  status: 'PARKED',
  battery: 72,
  latitude: 28.0947,
  longitude: -81.7234,
};

describe('MonumentMap', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
  });

  it('shows the actual town, nearest market, and closest Superchargers without the duplicate GPS footer', async () => {
    render(
      <MonumentMap
        fleet={[]}
        realFleet={[lakeAlfredCar]}
        realSyncStatus={{ state: 'success' }}
        teslaAccountConnected
        embedded
      />,
    );

    expect(screen.getByTestId('monument-map')).toBeInTheDocument();
    expect(screen.getByTestId('map-gps-count')).toHaveTextContent('1/1');
    expect(screen.queryByText('1 of 1 with live GPS.')).toBeNull();
    expect(screen.queryByTestId('monument-action-line')).toBeNull();

    await waitFor(() => {
      expect(screen.getByTestId('map-actual-town')).toHaveTextContent('Lake Alfred, FL');
    });
    expect(screen.getByTestId('map-gps-subline')).toHaveTextContent(/Lake Alfred, FL/);
    expect(screen.getByTestId('map-nearest-market')).toHaveTextContent(/Nearest market · Orlando/i);
    expect(screen.getByTestId('map-location-select')).toHaveDisplayValue(/My Location · Lake Alfred, FL/);

    await waitFor(() => {
      expect(screen.getByTestId('map-supercharger-list')).toHaveTextContent(/Winter Haven, FL/);
    });
    expect(screen.getAllByTestId('map-supercharger-row').length).toBeGreaterThanOrEqual(3);
    expect(screen.getByTestId('map-supercharger-list')).toHaveTextContent(/mi/);
    expect(screen.getAllByTestId('map-supercharger-directions').length).toBeGreaterThan(0);
    expect(screen.getByTestId('map-service-zone')).toHaveTextContent(/Live/);
  });

  it('uses asleep car GPS for town and market even when IP geolocation says Miami Beach', async () => {
    vi.stubGlobal('fetch', vi.fn((url) => {
      const href = String(url);
      if (href === '/api/geo') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            source: 'vercel-ip',
            cityId: 'miami',
            cityName: 'Miami',
            region: 'Miami Beach, FL',
            town: { label: 'Miami Beach, FL' },
            latitude: 25.7907,
            longitude: -80.13,
          }),
        });
      }
      return Promise.reject(new Error('offline'));
    }));

    render(
      <MonumentMap
        fleet={[]}
        realFleet={[{ ...lakeAlfredCar, status: 'ASLEEP', display_name: 'OCE', name: 'OCE', battery: 62 }]}
        realSyncStatus={{ state: 'success' }}
        teslaAccountConnected
        embedded
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('map-actual-town')).toHaveTextContent('Lake Alfred, FL');
    });
    expect(screen.getByTestId('map-nearest-market')).toHaveTextContent(/Nearest market · Orlando/i);
    expect(screen.getByTestId('map-location-select')).toHaveDisplayValue(/My Location · Lake Alfred, FL/);
    expect(screen.getByTestId('map-gps-subline')).toHaveTextContent(/asleep/i);
    expect(screen.queryByText(/Miami Beach/)).toBeNull();
  });

  it('restores last-known Lake Alfred GPS when the Tesla is asleep with no live fix', async () => {
    persistVehicleGps(lakeAlfredCar);
    vi.stubGlobal('fetch', vi.fn((url) => {
      const href = String(url);
      if (href === '/api/geo') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            source: 'vercel-ip',
            cityId: 'miami',
            cityName: 'Miami',
            region: 'Miami, FL',
            town: { label: 'Miami, FL' },
          }),
        });
      }
      return Promise.reject(new Error('offline'));
    }));

    render(
      <MonumentMap
        fleet={[]}
        realFleet={[{
          id: 'tesla-1',
          vin: lakeAlfredCar.vin,
          isReal: true,
          display_name: 'OCE',
          name: 'OCE',
          status: 'ASLEEP',
          battery: 62,
        }]}
        realSyncStatus={{ state: 'success' }}
        teslaAccountConnected
        embedded
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('map-actual-town')).toHaveTextContent('Lake Alfred, FL');
    });
    expect(screen.getByTestId('map-gps-count')).toHaveTextContent('1/1');
    expect(screen.getByTestId('map-gps-subline')).toHaveTextContent(/last-known/i);
    expect(screen.getByTestId('map-location-source')).toHaveTextContent(/Last-known parked location/i);
    expect(screen.getByTestId('map-nearest-market')).toHaveTextContent(/Nearest market · Orlando/i);
    expect(screen.queryByText(/Miami, FL/)).toBeNull();
    await waitFor(() => {
      expect(screen.getByTestId('map-supercharger-list')).toHaveTextContent(/Winter Haven, FL/);
    });
  });

  it('uses saved Home City instead of Miami IP geo when no GPS is cached yet', async () => {
    vi.stubGlobal('fetch', vi.fn((url) => {
      const href = String(url);
      if (href === '/api/geo') {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            source: 'vercel-ip',
            cityId: 'miami',
            cityName: 'Miami',
            region: 'Miami, FL',
            town: { label: 'Miami, FL' },
          }),
        });
      }
      if (href.includes('/api/superchargers')) {
        expect(href).toContain('lat=28.5383');
        return Promise.resolve({
          ok: true,
          json: async () => ({
            source: 'api',
            sites: [{ id: 'orl-1', name: 'Orlando, FL', latitude: 28.54, longitude: -81.38 }],
          }),
        });
      }
      return Promise.reject(new Error('offline'));
    }));

    render(
      <MonumentMap
        fleet={[]}
        realFleet={[{
          id: 'tesla-1',
          vin: lakeAlfredCar.vin,
          isReal: true,
          display_name: 'OCE',
          name: 'OCE',
          status: 'ASLEEP',
        }]}
        realSyncStatus={{ state: 'success' }}
        teslaAccountConnected
        embedded
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('map-location-source')).toHaveTextContent(/saved Home City/i);
    });
    expect(screen.getByTestId('map-nearest-market')).toHaveTextContent(/Nearest market · Orlando/i);
    expect(screen.getByTestId('map-use-phone-gps')).toHaveTextContent(/Use phone GPS/);
    expect(screen.queryByDisplayValue(/Miami, FL/)).toBeNull();
    await waitFor(() => {
      expect(screen.getByTestId('map-supercharger-list')).toHaveTextContent(/Orlando, FL/);
    });
  });
});
