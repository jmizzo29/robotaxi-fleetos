import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MonumentSettings from './MonumentSettings';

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

describe('MonumentSettings log out', () => {
  it('always renders a visible Log out action that can be confirmed', () => {
    render(
      <MonumentSettings
        realFleet={[{ vin: '5YJ3', isReal: true, display_name: 'Night Shift' }]}
        onNavigate={vi.fn()}
        embedded
      />,
    );

    const logout = screen.getByTestId('settings-log-out');
    expect(logout).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log out' })).toBeVisible();
    expect(screen.getByTestId('settings-scroll')).toHaveStyle({
      paddingBottom: 'max(2.75rem, calc(env(safe-area-inset-bottom, 0px) + 1.75rem))',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(screen.getByRole('group', { name: 'Confirm sign out' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
  });
});
