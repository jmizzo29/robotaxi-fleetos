import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import LandingEntryScreen from './LandingEntryScreen';

describe('LandingEntryScreen', () => {
  it('shows a Beta pill with the OwnerFleet brand lockup', () => {
    render(
      <LandingEntryScreen
        onNavigate={vi.fn()}
        onConnect={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'OwnerFleet' })).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Connect Tesla' })).toBeInTheDocument();
  });
});
