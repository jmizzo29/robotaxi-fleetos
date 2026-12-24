export const COST_LEDGER_OPEN_EVENT = 'ownerfleet-open-cost-ledger';

export function requestOpenCostLedger() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(COST_LEDGER_OPEN_EVENT));
  window.setTimeout(() => {
    document.getElementById('cost-break-even-ledger')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
    document.getElementById('cost-field-loanLeaseMonthly')?.focus();
  }, 80);
}
