import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import FleetMonumentPanel from './FleetMonumentPanel';

describe('FleetMonumentPanel', () => {
  it('shows a sleeping Tesla under Asleep, never Down', () => {
    render(
      <FleetMonumentPanel
        strip={{
          active: { value: '0' },
          charging: { value: '0' },
          asleep: { value: '1' },
          parked: { value: '0' },
          resting: { value: '1' },
          down: { value: '0' },
          offline: { value: '1' },
          service: { value: '0' },
        }}
        onSelectStatus={vi.fn()}
      />,
    );

    expect(screen.getByText('Online')).toBeInTheDocument();
    expect(screen.getByText('Charging')).toBeInTheDocument();
    expect(screen.getByText('Asleep')).toBeInTheDocument();
    expect(screen.queryByText('Down')).toBeNull();
    expect(screen.getByRole('button', { name: /asleep/i })).toHaveTextContent('1');
  });

  it('shows Down only when a car actually needs attention', () => {
    render(
      <FleetMonumentPanel
        strip={{
          active: { value: '0' },
          charging: { value: '0' },
          asleep: { value: '0' },
          parked: { value: '0' },
          resting: { value: '0' },
          down: { value: '1' },
          offline: { value: '0' },
          service: { value: '1' },
        }}
        onSelectStatus={vi.fn()}
      />,
    );

    expect(screen.getByText('Down')).toBeInTheDocument();
    expect(screen.queryByText('Asleep')).toBeNull();
  });
});
