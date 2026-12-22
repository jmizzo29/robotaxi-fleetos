import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getGrowSheetPayload } from '../../utils/monumentUtils';
import ExploreMarketSheet from './ExploreMarketSheet';

function renderGrowSheet(overrides = {}) {
  const payload = overrides.payload || getGrowSheetPayload([], 'Jacksonville');
  const onClose = overrides.onClose || vi.fn();
  const onStagePlan = overrides.onStagePlan || vi.fn();
  const onCompare = overrides.onCompare || vi.fn();

  render(
    <ExploreMarketSheet
      open
      payload={payload}
      onClose={onClose}
      onStagePlan={onStagePlan}
      onCompare={onCompare}
      staging={overrides.staging || false}
    />,
  );

  return { payload, onClose, onStagePlan, onCompare };
}

describe('ExploreMarketSheet Grow preview', () => {
  it('closes the Jacksonville preview from Close preview without staging a plan', () => {
    const { onClose, onStagePlan } = renderGrowSheet();

    expect(screen.getAllByRole('heading', { name: 'Jacksonville' }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/no personal weekly forecast/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/not live owner intelligence/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/market ledger/i).length).toBeGreaterThan(0);

    const closeButtons = screen.getAllByRole('button', { name: /close preview/i });
    expect(closeButtons.length).toBeGreaterThan(0);
    fireEvent.click(closeButtons[0]);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onStagePlan).not.toHaveBeenCalled();
  });

  it('keeps Compare Tampa wired and dismisses from the dimmed backdrop', () => {
    const { onClose, onCompare } = renderGrowSheet();

    fireEvent.click(screen.getAllByTestId('grow-compare-city')[0]);
    expect(onCompare).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByRole('button', { name: 'Close' })[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('still stages a plan when the payload includes a command', () => {
    const onClose = vi.fn();
    const onStagePlan = vi.fn();
    renderGrowSheet({
      payload: {
        ...getGrowSheetPayload([], 'Tampa'),
        command: 'Stage 2 vehicles for Tampa expansion',
        primaryLabel: 'Stage Tampa plan',
      },
      onClose,
      onStagePlan,
    });

    fireEvent.click(screen.getAllByRole('button', { name: /stage tampa plan/i })[0]);
    expect(onStagePlan).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });
});
