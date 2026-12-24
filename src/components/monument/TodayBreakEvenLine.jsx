import useCostLedger from '../../hooks/useCostLedger';
import { buildBreakEvenSummary, formatTodayBreakEvenLine } from '../../utils/costLedger';
import { monument, monumentType } from './monumentTokens';

export default function TodayBreakEvenLine({ onOpenLedger }) {
  const { ledger, configured } = useCostLedger();
  const summary = buildBreakEvenSummary({
    baseline: ledger.baseline,
    expenses: ledger.expenses,
  });
  const label = formatTodayBreakEvenLine(summary, configured);

  return (
    <button
      type="button"
      onClick={onOpenLedger}
      className={`w-full min-w-0 truncate text-left ${monumentType.monoSm}`}
      style={{ color: configured ? monument.inkMuted : monument.inkGhost }}
      data-testid="today-breakeven-line"
    >
      {configured ? `Break-even · ${label}` : label}
    </button>
  );
}
