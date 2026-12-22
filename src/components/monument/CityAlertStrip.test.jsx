import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CityAlertStrip from './CityAlertStrip';

describe('CityAlertStrip', () => {
  it('shows dated Austin restrictions and keeps them labeled as market notes', () => {
    render(<CityAlertStrip homeCity="austin" onChangeCity={vi.fn()} />);
    expect(screen.getByTestId('city-alert-strip')).toBeInTheDocument();
    expect(screen.getByText(/market notes, not live tesla telemetry/i)).toBeInTheDocument();
    expect(screen.getAllByText(/round rock service partially resumed/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/roads at 45 mph and faster restricted/i)).toBeInTheDocument();
    expect(screen.getAllByText(/dec 20, 2026/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/first private cybercab handover not yet confirmed/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Home city')).toBeInTheDocument();
    expect(screen.getByTestId('home-city-select')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Use phone location' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Dallas' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Tampa' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Orlando' })).toBeInTheDocument();
  });

  it('marks Phoenix as reported and unconfirmed', () => {
    render(<CityAlertStrip homeCity="phoenix" onChangeCity={vi.fn()} />);
    expect(screen.getByText(/reported, unconfirmed/i)).toBeInTheDocument();
  });
});
