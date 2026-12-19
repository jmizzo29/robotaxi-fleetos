import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CityAlertStrip from './CityAlertStrip';

describe('CityAlertStrip', () => {
  it('shows dated Austin restrictions and keeps them labeled as market notes', () => {
    render(<CityAlertStrip homeCity="austin" onChangeCity={vi.fn()} />);
    expect(screen.getByTestId('city-alert-strip')).toBeInTheDocument();
    expect(screen.getByText(/market notes, not live tesla telemetry/i)).toBeInTheDocument();
    expect(screen.getByText(/round rock and pflugerville service paused/i)).toBeInTheDocument();
    expect(screen.getByText(/dec 16, 2026/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Home city')).toBeInTheDocument();
  });

  it('marks Phoenix as reported and unconfirmed', () => {
    render(<CityAlertStrip homeCity="phoenix" onChangeCity={vi.fn()} />);
    expect(screen.getByText(/reported, unconfirmed/i)).toBeInTheDocument();
  });
});
