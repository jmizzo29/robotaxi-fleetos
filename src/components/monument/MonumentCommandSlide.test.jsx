import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TESLA_CONNECT_COPY } from '../../utils/teslaConnectState';
import MonumentCommandSlide from './MonumentCommandSlide';

describe('MonumentCommandSlide fleet connect CTA', () => {
  it('renders the disconnected fleet state once and starts Tesla connect on tap', () => {
    const onConnect = vi.fn();

    render(
      <MonumentCommandSlide
        page={{
          id: 'fleet',
          hero: {
            label: 'FLEET',
            amount: '0/0',
            subline: 'no vehicles yet',
          },
          footer: {
            line: TESLA_CONNECT_COPY,
            doItLabel: 'Connect Tesla',
            onDoItOverride: onConnect,
          },
          showFleetPanel: true,
        }}
        strip={{
          active: { value: '0' },
          charging: { value: '0' },
          offline: { value: '0' },
          service: { value: '0' },
        }}
        onHeroTap={vi.fn()}
        onDoIt={vi.fn()}
        onFleetStatusSelect={vi.fn()}
      />,
    );

    expect(screen.getByText('0/0')).toBeInTheDocument();
    expect(screen.getByText('no vehicles yet')).toBeInTheDocument();
    expect(screen.getByTestId('monument-action-line')).toHaveTextContent(TESLA_CONNECT_COPY);
    expect(screen.queryByText(/OwnerFleet user before syncing telemetry/i)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sync Tesla' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Connect Tesla' }));
    expect(onConnect).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('cost-breakeven-ledger')).toBeInTheDocument();
    expect(screen.getByTestId('day-one-ready-checklist')).toBeInTheDocument();
  });
});
