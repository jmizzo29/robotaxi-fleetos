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
    expect(screen.getByTestId('latest-owner-brief-item-las-vegas-robotaxi-depot-2026-12-31')).toHaveTextContent(/dec 31, 2026 · las vegas/i);
    expect(screen.getByText(/las vegas robotaxi depot approved at 3338 fremont st with 48 charging spaces/i)).toBeInTheDocument();
    expect(screen.getByText(/tesla ends 2026 with 3,081 robotaxis registered in texas/i)).toBeInTheDocument();
    expect(screen.getByText(/tesla's grand prairie \(dfw\) site approved for robotaxi cleaning and charging/i)).toBeInTheDocument();
    expect(screen.queryByText(/tesla robotaxi fleet passes 20m autonomous miles/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/police close round rock cybercab crash report with no citations/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/tesla robotaxi fleet passes 19m autonomous miles/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/japan drops steering wheel and pedal requirement for driverless cars/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/cybercab window sticker confirms 176 mpge epa rating/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/tesla expands tampa private robotaxi charging plans to 5 sites/i)).not.toBeInTheDocument();
    expect(within(screen.getByTestId('latest-owner-brief-item-las-vegas-robotaxi-depot-2026-12-31')).getByRole('link', { name: /source: @robotaxiradar on x/i })).toHaveAttribute(
      'href',
      'https://x.com/RobotaxiRadar/status/2138832887742939349',
    );

    fireEvent.click(screen.getByTestId('latest-owner-brief-see-all'));
    expect(onSeeAll).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /see all in network/i })).toBeInTheDocument();
  });
});
