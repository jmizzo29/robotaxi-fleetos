import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MonumentChainShell from './MonumentChainShell';

vi.mock('../../auth/FleetAuthContext', () => ({
  useFleetAuthStatus: () => ({ user: { firstName: 'Owner' } }),
}));

vi.mock('../../services/sessionService', () => ({
  getFleetOsSession: vi.fn(() => Promise.resolve({ authenticated: true, teslaConnected: false })),
  logoutFleetOsAccount: vi.fn(),
}));

vi.mock('../../services/teslaHealthService', () => ({
  startTeslaOAuth: vi.fn(() => ({ ok: true })),
}));

vi.mock('../../services/teslaService', () => ({
  wakeTeslaVehicle: vi.fn(),
  getTeslaVehicles: vi.fn(),
}));

vi.mock('../../services/betaCompliance', () => ({
  clearLocalComplianceState: vi.fn(),
}));

vi.mock('../../hooks/useOwnerAlert', () => ({
  default: () => ({ alert: null, dismiss: vi.fn() }),
}));

vi.mock('../../hooks/useNetworkEvents', () => ({
  default: () => ({
    configured: false,
    events: [],
    cities: [],
    loading: false,
    reload: vi.fn(),
  }),
}));

vi.mock('../../hooks/useOwnerOps', () => ({
  default: () => ({
    ops: { homeCity: 'austin' },
    update: vi.fn(),
    chooseHomeCity: vi.fn(),
  }),
}));

vi.mock('./MonumentMap', () => ({
  default: ({ mapActive = true }) => (
    <div data-testid="monument-map-stub" data-map-active={mapActive ? 'true' : 'false'}>
      <p>MAP</p>
      <div data-testid="command-map-frame" data-map-canvas="true">
        <canvas className="mapboxgl-canvas" data-testid="map-canvas" />
      </div>
    </div>
  ),
}));

vi.mock('./MonumentIntegrations', () => ({
  default: () => <div data-testid="monument-integrations-stub">Integrations</div>,
}));

vi.mock('./MonumentSettings', () => ({
  default: () => <div data-testid="monument-settings-stub">Settings</div>,
}));

vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));

function renderGrowShell() {
  return render(
    <MonumentChainShell
      route="overview"
      fleet={[]}
      realFleet={[]}
      realSyncStatus={{ state: 'idle' }}
      onNavigate={vi.fn()}
    />,
  );
}

describe('MonumentChainShell Grow city preview', () => {
  beforeEach(() => {
    window.HTMLElement.prototype.scrollTo = vi.fn();
  });

  it('opens Tampa, compares to Jacksonville, and closes the preview sheet', async () => {
    renderGrowShell();

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Grow' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Grow' }));
    expect(screen.getAllByText('GROW').length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: 'Explore' })[0]);

    expect(screen.getAllByRole('heading', { name: 'Tampa' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /close preview/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /compare jacksonville/i }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: /compare jacksonville/i })[0]);
    expect(screen.getAllByRole('heading', { name: 'Jacksonville' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /compare tampa/i }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: /close preview/i })[0]);

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /close preview/i })).toBeNull();
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Grow' }));
    expect(screen.getAllByText('GROW').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: 'Explore' }).length).toBeGreaterThan(0);
  });

  it('reopens the Grow preview after Close preview and can dismiss from the backdrop', async () => {
    renderGrowShell();

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Grow' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Grow' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Explore' })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: /close preview/i })[0]);

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Tampa' })).toBeNull();
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Grow' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Explore' })[0]);
    expect(screen.getAllByRole('heading', { name: 'Tampa' }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: 'Close' })[0]);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /close preview/i })).toBeNull();
    });
    expect(screen.getAllByText('GROW').length).toBeGreaterThan(0);
  });
});

describe('MonumentChainShell tab swipe order', () => {
  beforeEach(() => {
    window.HTMLElement.prototype.scrollTo = vi.fn();
  });

  it('renders mobile swipe pages in the same order as the bottom nav', async () => {
    renderGrowShell();

    await waitFor(() => {
      expect(screen.getByTestId('monument-swipe-pager')).toBeInTheDocument();
    });

    const labels = [...screen.getByTestId('monument-swipe-pager').children]
      .map((section) => section.getAttribute('aria-label'));
    expect(labels).toEqual(['today', 'map', 'fleet', 'network', 'settings']);
    expect(screen.getByText('Swipe for Map')).toBeInTheDocument();
  });

  it('moves from Today to Map when Map is selected, then on to Fleet', async () => {
    const onNavigate = vi.fn();
    const { rerender } = render(
      <MonumentChainShell
        route="overview"
        fleet={[]}
        realFleet={[]}
        realSyncStatus={{ state: 'idle' }}
        onNavigate={onNavigate}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Map' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Map' }));
    expect(onNavigate).toHaveBeenCalledWith('map');

    rerender(
      <MonumentChainShell
        route="map"
        fleet={[]}
        realFleet={[]}
        realSyncStatus={{ state: 'idle' }}
        onNavigate={onNavigate}
      />,
    );
    expect(screen.getByText('Swipe for Fleet')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Fleet' }));
    expect(onNavigate).toHaveBeenCalledWith('overview');

    rerender(
      <MonumentChainShell
        route="overview"
        fleet={[]}
        realFleet={[]}
        realSyncStatus={{ state: 'idle' }}
        onNavigate={onNavigate}
      />,
    );
    expect(screen.getByText('Swipe for Network')).toBeInTheDocument();
  });

  it('locks the pager when a gesture starts inside the map canvas', async () => {
    render(
      <MonumentChainShell
        route="map"
        fleet={[]}
        realFleet={[]}
        realSyncStatus={{ state: 'idle' }}
        onNavigate={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('monument-swipe-pager')).toBeInTheDocument();
    });

    const pager = screen.getByTestId('monument-swipe-pager');
    fireEvent.touchStart(pager.querySelector('[data-testid="map-canvas"]'));
    expect(pager).toHaveAttribute('data-map-gesture', 'true');
    expect(pager.style.overflowX).toBe('hidden');

    fireEvent.touchEnd(pager);
    expect(pager).not.toHaveAttribute('data-map-gesture');
  });

  it('does not lock the pager when a swipe starts on the map header', async () => {
    render(
      <MonumentChainShell
        route="map"
        fleet={[]}
        realFleet={[]}
        realSyncStatus={{ state: 'idle' }}
        onNavigate={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('monument-swipe-pager')).toBeInTheDocument();
    });

    const pager = screen.getByTestId('monument-swipe-pager');
    fireEvent.touchStart(pager.querySelector('[data-testid="monument-map-stub"] p'));
    expect(pager).not.toHaveAttribute('data-map-gesture');
  });

  it('activates the Map page when switching from Today by tap or swipe', async () => {
    const onNavigate = vi.fn();
    const { rerender } = render(
      <MonumentChainShell
        route="overview"
        fleet={[]}
        realFleet={[]}
        realSyncStatus={{ state: 'idle' }}
        onNavigate={onNavigate}
      />,
    );

    await waitFor(() => {
      expect(screen.getAllByTestId('monument-map-stub').some((node) => node.getAttribute('data-map-active') === 'false')).toBe(true);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Map' }));
    expect(onNavigate).toHaveBeenCalledWith('map');

    rerender(
      <MonumentChainShell
        route="map"
        fleet={[]}
        realFleet={[]}
        realSyncStatus={{ state: 'idle' }}
        onNavigate={onNavigate}
      />,
    );
    expect(screen.getAllByTestId('monument-map-stub').every((node) => node.getAttribute('data-map-active') === 'true')).toBe(true);

    const pager = screen.getByTestId('monument-swipe-pager');
    Object.defineProperty(pager, 'clientWidth', { configurable: true, value: 390 });
    pager.scrollLeft = 0;
    fireEvent.scroll(pager);
    rerender(
      <MonumentChainShell
        route="overview"
        fleet={[]}
        realFleet={[]}
        realSyncStatus={{ state: 'idle' }}
        onNavigate={onNavigate}
      />,
    );

    pager.scrollLeft = 390;
    fireEvent.scroll(pager);
    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith('map');
    });
  });
});
