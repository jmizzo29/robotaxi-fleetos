import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveCostBaseline } from '../../services/costLedgerStore';
import { selectHomeCity } from '../../services/ownerOpsStore';
import CostBreakEvenLedger from './CostBreakEvenLedger';
import DayOneReadyChecklist from './DayOneReadyChecklist';
import MonumentCommandSlide from './MonumentCommandSlide';

vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));

describe('Day 1 Ready checklist UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  it('starts compact, expands on tap, and never shows every guidance block at once', () => {
    selectHomeCity('orlando');
    render(<DayOneReadyChecklist />);

    expect(screen.getByTestId('day-one-ready-checklist')).toBeInTheDocument();
    expect(screen.getByTestId('day-one-score')).toHaveTextContent('0 of 6 ready · 0%');
    expect(screen.getByTestId('day-one-city-badge')).toHaveTextContent('Orlando, FL');
    expect(screen.queryByTestId('day-one-detail-insurance')).toBeNull();
    expect(screen.queryByText(/Personal auto policies typically exclude/i)).toBeNull();

    fireEvent.click(screen.getByTestId('day-one-expand-insurance'));
    expect(screen.getByTestId('day-one-expand-insurance')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('day-one-detail-insurance')).toHaveTextContent(/627\.748/);
    expect(screen.queryByTestId('day-one-detail-entity')).toBeNull();

    fireEvent.click(screen.getByTestId('day-one-expand-insurance'));
    expect(screen.queryByTestId('day-one-detail-insurance')).toBeNull();
  });

  it('updates the score when an item is checked and persists a personal note', () => {
    render(<DayOneReadyChecklist />);

    fireEvent.click(screen.getByTestId('day-one-check-insurance'));
    fireEvent.click(screen.getByTestId('day-one-check-entity'));
    expect(screen.getByTestId('day-one-score')).toHaveTextContent('2 of 6 ready · 33%');
    expect(screen.getByTestId('day-one-progress')).toHaveAttribute('aria-valuenow', '33');

    fireEvent.click(screen.getByTestId('day-one-expand-insurance'));
    fireEvent.change(screen.getByTestId('day-one-note-insurance'), {
      target: { value: 'Broker quote Friday' },
    });
    expect(screen.getByTestId('day-one-note-insurance')).toHaveValue('Broker quote Friday');

    fireEvent.click(screen.getByTestId('day-one-check-insurance'));
    expect(screen.getByTestId('day-one-score')).toHaveTextContent('1 of 6 ready · 17%');
  });

  it('auto-checks the cost item after monthly costs are saved and can open the ledger editor', () => {
    render(
      <>
        <CostBreakEvenLedger />
        <DayOneReadyChecklist />
      </>,
    );

    expect(screen.getByTestId('day-one-check-costs')).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(screen.getByTestId('day-one-expand-costs'));
    fireEvent.click(screen.getByTestId('day-one-open-costs'));
    expect(screen.getByTestId('cost-ledger-fields')).toBeInTheDocument();

    act(() => {
      saveCostBaseline('fleet', { loanLeaseMonthly: 420, insuranceMonthly: 180 });
    });
    expect(screen.getByTestId('day-one-check-costs')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('day-one-score')).toHaveTextContent('1 of 6 ready · 17%');
  });

  it('shows the planning label in preview and links Crew Handoff', () => {
    const onOpenCrew = vi.fn();
    render(<DayOneReadyChecklist planning onOpenCrew={onOpenCrew} />);

    expect(screen.getByTestId('day-one-planning-label')).toHaveTextContent(/sample \/ planning/i);
    fireEvent.click(screen.getByTestId('day-one-expand-crew'));
    fireEvent.click(screen.getByTestId('day-one-open-crew'));
    expect(onOpenCrew).toHaveBeenCalledTimes(1);
  });

  it('places the checklist below the Cost ledger on the signed-in Fleet slide', () => {
    render(
      <MonumentCommandSlide
        page={{
          id: 'fleet',
          hero: { label: 'FLEET', amount: '1/1', subline: '1 car ready' },
          footer: { line: 'Fleet ready.', doItLabel: 'Sync now' },
          showFleetPanel: true,
        }}
        strip={{
          active: { value: '1' },
          charging: { value: '0' },
          offline: { value: '0' },
          service: { value: '0' },
        }}
        realFleet={[{ vin: 'VIN1', name: 'Night Shift', isReal: true }]}
        onHeroTap={vi.fn()}
        onDoIt={vi.fn()}
        onFleetStatusSelect={vi.fn()}
      />,
    );

    const fleet = screen.getByTestId('command-fleet');
    const ledger = screen.getByTestId('cost-breakeven-ledger');
    const checklist = screen.getByTestId('day-one-ready-checklist');
    expect(fleet.compareDocumentPosition(ledger) & Node.DOCUMENT_POSITION_CONTAINED_BY).toBeTruthy();
    expect(ledger.compareDocumentPosition(checklist) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
