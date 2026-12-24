import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import OwnerBriefPanel from './OwnerBriefPanel';

vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));

describe('OwnerBriefPanel', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the bundled brief immediately with filters and a telemetry disclaimer', () => {
    render(<OwnerBriefPanel />);
    expect(screen.getByTestId('owner-brief')).toBeInTheDocument();
    expect(screen.getByTestId('owner-brief-disclaimer')).toHaveTextContent(/market news — not live tesla telemetry/i);
    expect(screen.getByTestId('owner-brief-updated')).toHaveTextContent(/last updated dec 24, 2026/i);
    expect(screen.getByText(/round rock service partially resumed/i)).toBeInTheDocument();
    expect(screen.getByText(/first personally owned cybercab completes autonomous delivery in austin/i)).toBeInTheDocument();
    expect(screen.queryByText(/first-buyer contract limits cybercab to personal use/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/texas robotaxi fleet tops 2,100 cybercabs/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Austin' }));
    expect(screen.getByText(/round rock service partially resumed/i)).toBeInTheDocument();
    expect(screen.getByText(/first personally owned cybercab completes autonomous delivery in austin/i)).toBeInTheDocument();
    expect(screen.queryByText(/cybercab rides launched at a \$5 promo fare/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All cities' }));
    expect(screen.getByText(/cybercab window sticker confirms 176 mpge epa rating/i)).toBeInTheDocument();
    expect(screen.getByText(/first-buyer contract limits cybercab to personal use/i)).toBeInTheDocument();
    expect(screen.getByText(/48-stall private tesla robotaxi hub filed near tampa airport/i)).toBeInTheDocument();
    expect(screen.getByText(/tesla expands tampa private robotaxi charging plans to 5 sites/i)).toBeInTheDocument();
    expect(screen.getByText(/tesla joins hamburg robotaxi trial talks/i)).toBeInTheDocument();
    expect(screen.getByText(/tesla robotaxi fleet passes 17m autonomous miles/i)).toBeInTheDocument();
    expect(screen.getByText(/texas robotaxi fleet tops 2,100 cybercabs/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Texas' }));
    expect(screen.getByText(/texas robotaxi fleet tops 2,100 cybercabs/i)).toBeInTheDocument();
    expect(screen.queryByText(/tesla robotaxi fleet passes 17m autonomous miles/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/first personally owned cybercab completes autonomous delivery in austin/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tampa' }));
    expect(screen.getByText(/48-stall private tesla robotaxi hub filed near tampa airport/i)).toBeInTheDocument();
    expect(screen.getByText(/tesla expands tampa private robotaxi charging plans to 5 sites/i)).toBeInTheDocument();
    expect(screen.queryByText(/tesla robotaxi fleet passes 17m autonomous miles/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All cities' }));
    fireEvent.click(screen.getByRole('button', { name: 'Contract' }));
    expect(screen.getByText(/first-buyer contract limits cybercab to personal use/i)).toBeInTheDocument();
    expect(screen.queryByText(/round rock service partially resumed/i)).not.toBeInTheDocument();
  });
});
