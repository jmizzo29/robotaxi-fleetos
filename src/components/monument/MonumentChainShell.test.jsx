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
  default: () => <div data-testid="monument-map-stub">Map</div>,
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
      expect(screen.getByText('GROW')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Explore' }));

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
    expect(screen.getByText('GROW')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explore' })).toBeInTheDocument();
  });

  it('reopens the Grow preview after Close preview and can dismiss from the backdrop', async () => {
    renderGrowShell();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Explore' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Explore' }));
    fireEvent.click(screen.getAllByRole('button', { name: /close preview/i })[0]);

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Tampa' })).toBeNull();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Explore' }));
    expect(screen.getAllByRole('heading', { name: 'Tampa' }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: 'Close' })[0]);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /close preview/i })).toBeNull();
    });
    expect(screen.getByText('GROW')).toBeInTheDocument();
  });
});
