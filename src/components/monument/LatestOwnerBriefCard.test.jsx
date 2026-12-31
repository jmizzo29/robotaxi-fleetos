import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LatestOwnerBriefCard from './LatestOwnerBriefCard';

vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));

describe('LatestOwnerBriefCard', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('shows the newest Owner Brief headlines with date, city, and source links', () => {
    const onSeeAll = vi.fn();
    render(<LatestOwnerBriefCard onSeeAll={onSeeAll} />);

    const card = screen.getByTestId('latest-owner-brief');
    expect(card).toHaveTextContent('Latest Owner Brief');
    expect(screen.getByTestId('latest-owner-brief-disclaimer')).toHaveTextContent(/not live tesla telemetry/i);
    expect(screen.getByTestId('latest-owner-brief-item-grand-prairie-robotaxi-depot-2026-12-30')).toHaveTextContent(/dec 30, 2026 · dallas/i);
    expect(screen.getByText(/tesla's grand prairie \(dfw\) site approved for robotaxi cleaning and charging/i)).toBeInTheDocument();
    expect(screen.getByText(/tesla robotaxi fleet passes 20m autonomous miles/i)).toBeInTheDocument();
    expect(screen.getByText(/police close round rock cybercab crash report with no citations/i)).toBeInTheDocument();
    expect(screen.queryByText(/tesla robotaxi fleet passes 19m autonomous miles/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/japan drops steering wheel and pedal requirement for driverless cars/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/cybercab window sticker confirms 176 mpge epa rating/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/tesla expands tampa private robotaxi charging plans to 5 sites/i)).not.toBeInTheDocument();
    expect(within(screen.getByTestId('latest-owner-brief-item-grand-prairie-robotaxi-depot-2026-12-30')).getByRole('link', { name: /source: @robotaxiradar on x/i })).toHaveAttribute(
      'href',
      'https://x.com/RobotaxiRadar/status/2138310607937908868',
    );

    fireEvent.click(screen.getByTestId('latest-owner-brief-see-all'));
    expect(onSeeAll).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /see all in network/i })).toBeInTheDocument();
  });
});
