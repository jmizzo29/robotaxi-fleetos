import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MonumentNetwork from './MonumentNetwork';

vi.mock('../../auth/FleetAuthContext', () => ({
  useFleetAuthStatus: () => ({ user: { firstName: 'Owner' } }),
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

vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));

describe('MonumentNetwork', () => {
  it('shows Owner Brief first with dated market news, not live telemetry', () => {
    render(<MonumentNetwork fleet={[]} realFleet={[]} onNavigate={vi.fn()} />);
    expect(screen.getByTestId('monument-network')).toBeInTheDocument();
    expect(screen.getByTestId('owner-brief')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /owner brief/i })).toBeInTheDocument();
    expect(screen.getByTestId('owner-brief-disclaimer')).toHaveTextContent(/not live tesla telemetry/i);
    expect(screen.getByRole('button', { name: 'All cities' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('owner-brief-city-filters')).toHaveClass('overflow-x-auto');
    expect(screen.getByTestId('owner-brief-topic-filters')).toHaveClass('overflow-x-auto');
    expect(screen.getByText(/cybercab window sticker confirms 176 mpge epa rating/i)).toBeInTheDocument();
    expect(screen.getAllByText(/round rock service partially resumed/i).length).toBeGreaterThan(0);
  });

  it('closes the watch-market preview from Close preview', async () => {
    render(<MonumentNetwork fleet={[]} realFleet={[]} onNavigate={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /review watch markets/i }));
    expect(screen.getAllByRole('heading', { name: 'Tampa' }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: /compare jacksonville/i })[0]);
    expect(screen.getAllByRole('heading', { name: 'Jacksonville' }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: /close preview/i })[0]);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /close preview/i })).toBeNull();
    });
    expect(screen.getByTestId('monument-network')).toBeInTheDocument();
  });
});
