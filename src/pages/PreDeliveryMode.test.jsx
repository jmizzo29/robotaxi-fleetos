import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PreDeliveryMode from './PreDeliveryMode';

vi.mock('../services/teslaHealthService', () => ({
  startTeslaOAuth: vi.fn(() => ({ ok: true })),
}));

vi.mock('../components/home/CommandMapPreview', () => ({
  default: () => <div data-testid="preview-map">Preview map</div>,
}));

vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));

describe('PreDeliveryMode', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.scrollTo = vi.fn();
  });

  it('lets a future buyer pick a city and open the profit calculator without Tesla sign-in', () => {
    render(<PreDeliveryMode onNavigate={vi.fn()} />);
    expect(screen.getByTestId('pre-delivery-mode')).toBeInTheDocument();
    expect(screen.getByText(/preview · sample data/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Connect Tesla' })).toBeInTheDocument();

    expect(screen.getByTestId('pre-delivery-intro')).toHaveTextContent(/sample data preview — connect your tesla for live status/i);
    expect(screen.queryByTestId('pre-delivery-commercial-note')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('pre-delivery-contract-toggle'));
    expect(screen.getByTestId('pre-delivery-contract-toggle')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('pre-delivery-commercial-note')).toHaveTextContent(/personal, non-commercial use/i);
    fireEvent.click(screen.getByTestId('pre-delivery-contract-toggle'));
    expect(screen.getByTestId('pre-delivery-contract-toggle')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('pre-delivery-commercial-note')).not.toBeInTheDocument();
    expect(screen.getByTestId('pre-delivery-tabs')).toHaveClass('overflow-x-auto');
    expect(screen.getByTestId('owner-brief')).toBeInTheDocument();
    expect(screen.getByTestId('day-one-ready-checklist')).toBeInTheDocument();
    expect(screen.getByTestId('day-one-planning-label')).toHaveTextContent(/sample \/ planning/i);
    expect(screen.getByTestId('day-one-city-badge')).toHaveTextContent(/Austin, TX/);
    expect(screen.getByText(/market news — not live tesla telemetry/i)).toBeInTheDocument();
    expect(screen.getByTestId('owner-brief-city-filters')).toHaveClass('overflow-x-auto');
    expect(screen.getByTestId('owner-brief-topic-filters')).toHaveClass('overflow-x-auto');
    expect(screen.getByRole('button', { name: 'All cities' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/cybercab window sticker confirms 176 mpge epa rating/i)).toBeInTheDocument();
    expect(screen.getByText(/first personally owned cybercab completes autonomous delivery in austin/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'City' }));
    expect(screen.getByRole('button', { name: 'Dallas' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tampa' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Miami' }));
    expect(screen.getByText(/cybercab rides launched at \$5/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Dallas' }));
    expect(screen.getByText(/cybercab rides running since nov 19/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tampa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Map' }));
    expect(screen.getAllByText(/tampa private robotaxi hub/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/tampa airport private robotaxi hub/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/planned · private/i)).toBeInTheDocument();
    expect(screen.getByText(/pre-application · private/i)).toBeInTheDocument();
    expect(screen.getAllByText(/not open to the public or private owners/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Command' }));
    expect(screen.getByTestId('today-framing')).toHaveTextContent('Your car, city status, and Owner Brief.');
    expect(screen.getByTestId('latest-owner-brief')).toBeInTheDocument();
    expect(screen.getByText(/tesla's grand prairie \(dfw\) site approved for robotaxi cleaning and charging/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /see all in brief/i }));
    expect(screen.getByTestId('owner-brief')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All cities' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Profit' }));
    expect(screen.getByTestId('unit-economics')).toBeInTheDocument();
    expect(screen.getByTestId('unit-economics-commercial-note')).toHaveTextContent(/hypothetical until commercial owner use opens/i);
    expect(screen.getByLabelText('Cybercab price')).toHaveValue(29990);
    expect(screen.getByLabelText('Autonomy subscription')).toHaveValue(299);
    fireEvent.click(screen.getByTestId('fare-mode-promo'));
    expect(screen.getByTestId('unit-breakeven-rides')).toBeInTheDocument();
    expect(screen.getByTestId('pre-delivery-ledger-label')).toHaveTextContent(/sample \/ planning ledger/i);
    expect(screen.getByTestId('cost-breakeven-ledger')).toBeInTheDocument();
    expect(screen.getByTestId('cost-ledger-mode')).toHaveTextContent(/sample \/ planning mode/i);
    expect(screen.getByTestId('day-one-ready-checklist')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('cybercab-baseline-preset'));
    expect(screen.getByLabelText('FSD / Cybercab subscription')).toHaveValue(299);
    fireEvent.click(screen.getByTestId('cost-ledger-log'));
    fireEvent.change(screen.getByTestId('expense-amount'), { target: { value: '24' } });
    fireEvent.click(screen.getByTestId('expense-save'));
    expect(screen.getByTestId('cost-ledger-logged')).toHaveTextContent('$24.00');
  });
});
