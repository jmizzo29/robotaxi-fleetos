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

  it('states the OwnerFleet promise in plain English without AI wording', () => {
    render(
      <LandingEntryScreen
        onNavigate={vi.fn()}
        onConnect={vi.fn()}
      />,
    );

    expect(screen.getByTestId('landing-hero-headline')).toHaveTextContent('Track your Tesla today.');
    expect(screen.getByTestId('landing-hero-subcopy')).toHaveTextContent(/follow where robotaxi is opening/i);
    expect(screen.getByTestId('landing-hero-subcopy')).toHaveTextContent(/run your fleet like a business the day private earnings go live/i);
    expect(screen.getByText(/not affiliated with tesla, inc\./i)).toBeInTheDocument();
    expect(screen.queryByText(/command your fleet/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\bAI\b/)).not.toBeInTheDocument();
  });
});
