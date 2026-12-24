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
    expect(screen.getByTestId('latest-owner-brief-item-robotaxi-18m-miles-2026-12-24')).toHaveTextContent(/dec 24, 2026 · national/i);
    expect(screen.getByText(/tesla robotaxi fleet passes 18m autonomous miles/i)).toBeInTheDocument();
    expect(screen.getByText(/cybercab window sticker confirms 176 mpge epa rating/i)).toBeInTheDocument();
    expect(screen.getByText(/tesla expands tampa private robotaxi charging plans to 5 sites/i)).toBeInTheDocument();
    expect(screen.queryByText(/first personally owned cybercab completes autonomous delivery in austin/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/tesla joins hamburg robotaxi trial talks/i)).not.toBeInTheDocument();
    expect(within(screen.getByTestId('latest-owner-brief-item-robotaxi-18m-miles-2026-12-24')).getByRole('link', { name: /source: @robotaxiradar on x/i })).toHaveAttribute(
      'href',
      'https://x.com/RobotaxiRadar/status/2136215661294526550',
    );

    fireEvent.click(screen.getByTestId('latest-owner-brief-see-all'));
    expect(onSeeAll).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /see all in network/i })).toBeInTheDocument();
  });
});
