import { render, screen } from '@testing-library/react';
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
    expect(screen.getAllByText(/round rock service partially resumed/i).length).toBeGreaterThan(0);
  });
});
