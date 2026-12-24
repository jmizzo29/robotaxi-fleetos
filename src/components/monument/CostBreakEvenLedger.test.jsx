import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveCostBaseline } from '../../services/costLedgerStore';
import CommandDesk from './CommandDesk';
import CostBreakEvenLedger from './CostBreakEvenLedger';
import MonumentCommandSlide from './MonumentCommandSlide';
import TodayBreakEvenLine from './TodayBreakEvenLine';

vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));

describe('Cost & Break-Even Ledger UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the summary, honesty label, and monthly fields', () => {
    render(<CostBreakEvenLedger startOpen />);

    expect(screen.getByTestId('cost-breakeven-ledger')).toBeInTheDocument();
    expect(screen.getByText('Cost & Break-Even')).toBeInTheDocument();
    expect(screen.getByTestId('cost-ledger-honesty')).toHaveTextContent(/not live Tesla billing or Robotaxi fares/i);
    expect(screen.queryByText(/Separate from hypothetical Robotaxi fares/i)).toBeNull();
    expect(screen.queryByText(/Calculated from your entered costs/i)).toBeNull();
    expect(screen.getAllByText(/not live Tesla billing or Robotaxi fares/i)).toHaveLength(1);
    expect(screen.getByLabelText('Loan / lease payment')).toHaveValue(0);
    expect(screen.getByTestId('cybercab-baseline-label')).toHaveTextContent(/\$29,990 financed/i);
    expect(screen.getByTestId('cybercab-baseline-label')).toHaveTextContent(/\$299\/mo subscription/i);
  });

  it('applies subscription presets and the Cybercab baseline, then updates daily break-even', () => {
    render(<CostBreakEvenLedger startOpen />);

    fireEvent.click(screen.getByTestId('subscription-preset-fsd'));
    expect(screen.getByLabelText('FSD / Cybercab subscription')).toHaveValue(99);

    fireEvent.click(screen.getByTestId('subscription-preset-cybercab'));
    expect(screen.getByLabelText('FSD / Cybercab subscription')).toHaveValue(299);

    fireEvent.click(screen.getByTestId('cybercab-baseline-preset'));
    expect(screen.getByLabelText('Loan / lease payment')).not.toHaveValue(0);
    expect(screen.getByLabelText('FSD / Cybercab subscription')).toHaveValue(299);
    expect(screen.getByTestId('cost-ledger-monthly')).not.toHaveTextContent('$0.00');
    expect(screen.getByTestId('cost-ledger-daily-copy')).toHaveTextContent(/day net needed to break even/);
  });

  it('logs an expense, updates this month of spend, and supports delete with undo', () => {
    render(<CostBreakEvenLedger startOpen />);

    fireEvent.change(screen.getByLabelText('Loan / lease payment'), { target: { value: '300' } });
    expect(screen.getByTestId('cost-ledger-daily')).toHaveTextContent('$10.00');

    fireEvent.click(screen.getByTestId('cost-ledger-log'));
    fireEvent.change(screen.getByTestId('expense-amount'), { target: { value: '30' } });
    fireEvent.change(screen.getByTestId('expense-category'), { target: { value: 'Cleaning' } });
    fireEvent.change(screen.getByTestId('expense-note'), { target: { value: 'Interior wipe' } });
    fireEvent.click(screen.getByTestId('expense-save'));

    expect(screen.getByTestId('cost-ledger-logged')).toHaveTextContent('$30.00');
    expect(screen.getByTestId('cost-ledger-monthly')).toHaveTextContent('$330.00');
    expect(screen.getByTestId('cost-ledger-daily')).toHaveTextContent('$11.00');
    expect(screen.getByTestId('cost-expense-list')).toHaveTextContent('Cleaning · $30.00');
    expect(screen.getByTestId('cost-expense-list')).toHaveTextContent('Interior wipe');

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByTestId('cost-ledger-logged')).toHaveTextContent('$0.00');
    expect(screen.getByTestId('expense-undo')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('expense-undo'));
    expect(screen.getByTestId('cost-ledger-logged')).toHaveTextContent('$30.00');
    expect(screen.getByTestId('cost-expense-list')).toHaveTextContent('Interior wipe');
  });

  it('shows a one-line Today setup link until costs are saved, then the break-even summary', () => {
    const onOpenLedger = vi.fn();
    const { rerender } = render(<TodayBreakEvenLine onOpenLedger={onOpenLedger} />);
    expect(screen.getByTestId('today-breakeven-line')).toHaveTextContent('Set up monthly costs');

    fireEvent.click(screen.getByTestId('today-breakeven-line'));
    expect(onOpenLedger).toHaveBeenCalledTimes(1);

    saveCostBaseline('fleet', { loanLeaseMonthly: 300 });
    rerender(<TodayBreakEvenLine onOpenLedger={onOpenLedger} />);
    expect(screen.getByTestId('today-breakeven-line')).toHaveTextContent('$300.00/mo · $10.00/day to break even');
  });

  it('puts the compact ledger on the signed-in Fleet slide', () => {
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

    expect(screen.getByTestId('command-fleet')).toBeInTheDocument();
    expect(screen.getByTestId('cost-breakeven-ledger')).toBeInTheDocument();
    expect(screen.getByTestId('day-one-ready-checklist')).toBeInTheDocument();
  });

  it('keeps the Today break-even line off Pre-delivery Command preview', () => {
    render(
      <CommandDesk
        preview
        realFleet={[]}
        footer={{ line: 'Preview.', doItLabel: 'Connect Tesla' }}
        onDoIt={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('today-breakeven-line')).toBeNull();
  });
});
