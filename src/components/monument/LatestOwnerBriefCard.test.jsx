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
    expect(screen.getByTestId('latest-owner-brief-item-robotaxi-19m-miles-2026-12-27')).toHaveTextContent(/dec 27, 2026 · national/i);
    expect(screen.getByText(/tesla robotaxi fleet passes 19m autonomous miles/i)).toBeInTheDocument();
    expect(screen.getByText(/japan drops steering wheel and pedal requirement for driverless cars/i)).toBeInTheDocument();
    expect(screen.getByText(/tesla robotaxi fleet passes 18m autonomous miles/i)).toBeInTheDocument();
    expect(screen.queryByText(/cybercab window sticker confirms 176 mpge epa rating/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/tesla expands tampa private robotaxi charging plans to 5 sites/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/first personally owned cybercab completes autonomous delivery in austin/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/tesla joins hamburg robotaxi trial talks/i)).not.toBeInTheDocument();
    expect(within(screen.getByTestId('latest-owner-brief-item-robotaxi-19m-miles-2026-12-27')).getByRole('link', { name: /source: @robotaxiradar on x/i })).toHaveAttribute(
      'href',
      'https://x.com/RobotaxiRadar/status/2137213285347004428',
    );

    fireEvent.click(screen.getByTestId('latest-owner-brief-see-all'));
    expect(onSeeAll).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /see all in network/i })).toBeInTheDocument();
  });
});
