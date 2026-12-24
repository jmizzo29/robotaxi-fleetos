import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import NearbyLocalCard from './NearbyLocalCard';

describe('NearbyLocalCard Supercharger status', () => {
  it('shows the loading message only while lookup is in flight', () => {
    const { rerender } = render(
      <NearbyLocalCard
        townLabel="Lake Alfred, FL"
        nearestMarketId="orlando"
        chargers={[]}
        vehicles={[{ id: 'tesla-1' }]}
        chargersStatus="loading"
      />,
    );
    expect(screen.getByTestId('map-supercharger-status')).toHaveTextContent('Looking up nearby Superchargers');

    rerender(
      <NearbyLocalCard
        townLabel="Lake Alfred, FL"
        nearestMarketId="orlando"
        chargers={[]}
        vehicles={[{ id: 'tesla-1' }]}
        chargersStatus="empty"
      />,
    );
    expect(screen.getByTestId('map-supercharger-status')).toHaveTextContent('No nearby Superchargers found');
    expect(screen.queryByText(/Looking up nearby Superchargers/)).toBeNull();
  });

  it('shows a failure message instead of hanging on lookup', () => {
    render(
      <NearbyLocalCard
        townLabel="Lake Alfred, FL"
        nearestMarketId="orlando"
        chargers={[]}
        vehicles={[{ id: 'tesla-1' }]}
        chargersStatus="error"
      />,
    );
    expect(screen.getByTestId('map-supercharger-status')).toHaveTextContent(/Could not load nearby Superchargers/);
  });
});
