import { useEffect, useMemo, useState } from 'react';
import useCostLedger from '../../hooks/useCostLedger';
import { COST_LEDGER_OPEN_EVENT } from '../../utils/costLedgerOpen';
import {
  COST_LEDGER_FIELDS,
  COST_LEDGER_HONESTY,
  COST_LEDGER_PLANNING_LABEL,
  CYBERCAB_BASELINE_LABEL,
  EXPENSE_CATEGORIES,
  SUBSCRIPTION_PRESETS,
  buildBreakEvenSummary,
  todayIsoDate,
  vehicleLedgerScopes,
} from '../../utils/costLedger';
import {
  dedupeImportedBills,
  formatImportedBillsStatus,
} from '../../utils/teslaSuperchargerBilling';
import { extractOdometerMiles } from '../../utils/teslaVehicleHealth';
import {
  fleetMonthlyMilesFromHistory,
  monthlyMilesFromHistory,
  recordFleetOdometers,
} from '../../services/odometerHistoryStore';
import { importTeslaSuperchargerBills, previewImportResult } from '../../services/teslaSuperchargerService';
import { monument, monumentType } from './monumentTokens';

function Field({ label, suffix, value, onChange, testId }) {
  return (
    <label className="block min-w-0">
      <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>{label}</span>
      <span className="mt-1 flex min-w-0 items-center gap-2 border-b py-1" style={{ borderColor: monument.hairline }}>
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="1"
          value={value}
          onChange={(event) => onChange(event.target.value === '' ? 0 : Number(event.target.value))}
          className={`w-full min-w-0 bg-transparent ${monumentType.mono}`}
          style={{ color: monument.ink }}
          aria-label={label}
          id={testId}
          data-testid={testId}
        />
        <span className={`shrink-0 ${monumentType.revealHint}`} style={{ color: monument.inkGhost }}>{suffix}</span>
      </span>
    </label>
  );
}

export default function CostBreakEvenLedger({
  vehicles = [],
  planning = false,
  preview = false,
  teslaConnected = false,
  compact = false,
  startOpen = false,
}) {
  const {
    scope,
    ledger,
    setScope,
    saveBaseline,
    applySubscription,
    applyCybercabPreset,
    addExpense,
    importExpenses,
    removeExpense,
    undoExpense,
  } = useCostLedger();
  const scopes = useMemo(() => vehicleLedgerScopes(vehicles), [vehicles]);
  const [editing, setEditing] = useState(startOpen || planning);
  const [logging, setLogging] = useState(false);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Charging');
  const [date, setDate] = useState(todayIsoDate());
  const [note, setNote] = useState('');
  const [undo, setUndo] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const liveTesla = Boolean(teslaConnected) && !preview && !planning;
  const showImport = liveTesla || preview || planning;

  useEffect(() => {
    if (!scopes.some((item) => item.key === scope)) {
      setScope(scopes[0]?.key || 'fleet');
    }
  }, [scope, scopes, setScope]);

  useEffect(() => {
    if (!undo) return undefined;
    const timer = window.setTimeout(() => setUndo(null), 6000);
    return () => window.clearTimeout(timer);
  }, [undo]);

  useEffect(() => {
    const openEditor = () => setEditing(true);
    window.addEventListener(COST_LEDGER_OPEN_EVENT, openEditor);
    return () => window.removeEventListener(COST_LEDGER_OPEN_EVENT, openEditor);
  }, []);

  useEffect(() => {
    if (!liveTesla) return;
    recordFleetOdometers(vehicles);
  }, [liveTesla, vehicles]);

  const derivedMonthlyMiles = useMemo(() => {
    if (!liveTesla) return null;
    const monthKey = todayIsoDate().slice(0, 7);
    if (scope && scope !== 'fleet') return monthlyMilesFromHistory(scope, { monthKey });
    return fleetMonthlyMilesFromHistory(vehicles, { monthKey });
  }, [liveTesla, scope, vehicles]);

  const summary = buildBreakEvenSummary({
    baseline: ledger.baseline,
    expenses: ledger.expenses,
    derivedMonthlyMiles,
  });

  const scopedVehicle = vehicles.find((vehicle) => String(vehicle.vin || vehicle.id) === scope) || vehicles[0] || null;
  const scopedOdometer = extractOdometerMiles(scopedVehicle || {});

  const updateField = (key, value) => {
    saveBaseline(scope, { ...ledger.baseline, [key]: value });
  };

  const submitExpense = (event) => {
    event.preventDefault();
    addExpense(scope, {
      amount,
      category,
      date: date || todayIsoDate(),
      note,
    });
    setAmount('');
    setNote('');
    setDate(todayIsoDate());
    setLogging(false);
  };

  const handleDelete = (expenseId) => {
    const removed = removeExpense(scope, expenseId);
    if (removed) setUndo(removed);
  };

  const handleImportBills = async () => {
    if (preview || planning || !liveTesla) {
      setImportStatus(previewImportResult().reason);
      return;
    }
    setImporting(true);
    setImportStatus('');
    try {
      const result = await importTeslaSuperchargerBills({ vin: scope !== 'fleet' ? scope : undefined });
      if (!result.ok) {
        setImportStatus(result.reason);
        return;
      }
      const fresh = dedupeImportedBills(ledger.expenses, result.expenses);
      const imported = importExpenses(scope, fresh);
      const importedTotal = imported.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
      setImportStatus(formatImportedBillsStatus({
        importedCount: imported.length,
        importedTotal,
      }));
    } catch (error) {
      setImportStatus(error?.message || 'Tesla charging history is unavailable right now. No bills were imported.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <section
      id="cost-break-even-ledger"
      className={`min-w-0 overflow-x-hidden rounded-2xl border px-4 py-4 ${compact ? '' : ''}`}
      style={{ borderColor: monument.hairline, backgroundColor: monument.surface }}
      data-testid="cost-breakeven-ledger"
      aria-label="Cost and Break-Even Ledger"
    >
      <p className={monumentType.label} style={{ color: monument.ink }}>Cost & Break-Even</p>
      <p
        className={`mt-2 ${monumentType.monoSm}`}
        style={{ color: planning ? monument.projected : monument.inkMuted }}
        data-testid={planning ? 'cost-ledger-mode' : 'cost-ledger-honesty'}
      >
        {planning ? COST_LEDGER_PLANNING_LABEL : COST_LEDGER_HONESTY}
      </p>

      {scopes.length > 1 && (
        <div className="mt-3 flex min-w-0 flex-wrap gap-2" role="group" aria-label="Choose vehicle costs" data-testid="cost-ledger-scope">
          {scopes.map((item) => {
            const active = item.key === scope;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setScope(item.key)}
                className={`rounded-full border px-3 py-1.5 ${monumentType.actionLink}`}
                style={{
                  borderColor: active ? monument.action : monument.hairline,
                  color: active ? monument.action : monument.inkMuted,
                }}
                aria-pressed={active}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Monthly cost</p>
          <p className={`mt-2 truncate ${monumentType.monumentSm}`} style={{ color: monument.ink }} data-testid="cost-ledger-monthly">
            {summary.monthlyLabel}
          </p>
        </div>
        <div className="min-w-0">
          <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Daily break-even</p>
          <p className={`mt-2 truncate ${monumentType.monumentSm}`} style={{ color: monument.projected }} data-testid="cost-ledger-daily">
            {summary.dailyLabel}
          </p>
        </div>
      </div>
      {summary.costPerMileLabel && (
        <p className={`mt-2 ${monumentType.mono}`} style={{ color: monument.ink }} data-testid="cost-ledger-per-mile">
          Cost per mile {summary.costPerMileLabel}
        </p>
      )}
      {scopedOdometer != null && (
        <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }} data-testid="cost-ledger-odometer">
          Odometer {scopedOdometer.toLocaleString()} mi
          {summary.monthlyMilesSource === 'odometer' ? ` · ${summary.monthlyMiles.toLocaleString()} mi this month from Tesla` : ''}
        </p>
      )}
      <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }} data-testid="cost-ledger-daily-copy">
        {summary.dailyCopy}
      </p>
      <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkGhost }} data-testid="cost-ledger-annual">
        Annualized cost {summary.annualizedLabel}
      </p>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        <button
          type="button"
          onClick={() => setEditing((open) => !open)}
          className={monumentType.actionLink}
          style={{ color: monument.action }}
          data-testid="cost-ledger-edit"
        >
          {editing ? 'Hide costs' : 'Edit monthly costs'}
        </button>
        <button
          type="button"
          onClick={() => setLogging((open) => !open)}
          className={monumentType.actionLink}
          style={{ color: monument.action }}
          data-testid="cost-ledger-log"
        >
          {logging ? 'Cancel expense' : 'Log expense'}
        </button>
        {showImport && (
          <button
            type="button"
            onClick={handleImportBills}
            disabled={importing}
            className={monumentType.actionLink}
            style={{ color: liveTesla ? monument.action : monument.inkMuted }}
            data-testid="cost-ledger-import-supercharger"
          >
            {importing
              ? 'Importing…'
              : liveTesla
                ? 'Import Supercharger bills'
                : 'Import Supercharger bills · needs live Tesla'}
          </button>
        )}
      </div>
      {importStatus && (
        <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }} data-testid="cost-ledger-import-status">
          {importStatus}
        </p>
      )}

      {editing && (
        <div className="mt-4" data-testid="cost-ledger-fields">
          <div className="flex min-w-0 flex-wrap gap-2">
            {SUBSCRIPTION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applySubscription(scope, preset.amount)}
                className={`rounded-full border px-3 py-1.5 ${monumentType.actionLink}`}
                style={{
                  borderColor: ledger.baseline.subscriptionMonthly === preset.amount ? monument.action : monument.hairline,
                  color: ledger.baseline.subscriptionMonthly === preset.amount ? monument.action : monument.inkMuted,
                }}
                data-testid={`subscription-preset-${preset.id}`}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => document.getElementById('cost-field-subscriptionMonthly')?.focus()}
              className={`rounded-full border px-3 py-1.5 ${monumentType.actionLink}`}
              style={{
                borderColor: ![0, 99, 299].includes(ledger.baseline.subscriptionMonthly) ? monument.action : monument.hairline,
                color: ![0, 99, 299].includes(ledger.baseline.subscriptionMonthly) ? monument.action : monument.inkMuted,
              }}
              data-testid="subscription-preset-custom"
            >
              Custom
            </button>
          </div>

          <button
            type="button"
            onClick={() => applyCybercabPreset(scope)}
            className={`mt-3 text-left ${monumentType.actionLink}`}
            style={{ color: monument.projected }}
            data-testid="cybercab-baseline-preset"
          >
            Cybercab baseline preset
          </button>
          <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkGhost }} data-testid="cybercab-baseline-label">
            {CYBERCAB_BASELINE_LABEL}
          </p>

          <form className="mt-4 grid gap-3" onSubmit={(event) => event.preventDefault()}>
            {COST_LEDGER_FIELDS.map((field) => (
              <Field
                key={field.key}
                label={field.label}
                suffix={field.suffix}
                value={ledger.baseline[field.key]}
                onChange={(value) => updateField(field.key, value)}
                testId={`cost-field-${field.key}`}
              />
            ))}
            <Field
              label="Monthly miles"
              suffix="mi / mo"
              value={ledger.baseline.monthlyMiles}
              onChange={(value) => updateField('monthlyMiles', value)}
              testId="cost-field-monthlyMiles"
            />
          </form>
        </div>
      )}

      {logging && (
        <form className="mt-4 grid gap-3" onSubmit={submitExpense} data-testid="cost-expense-form">
          <label className="block min-w-0">
            <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Amount</span>
            <span className="mt-1 flex min-w-0 items-center gap-2 border-b py-1" style={{ borderColor: monument.hairline }}>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className={`w-full min-w-0 bg-transparent ${monumentType.mono}`}
                style={{ color: monument.ink }}
                aria-label="Expense amount"
                data-testid="expense-amount"
                required
              />
              <span className={`shrink-0 ${monumentType.revealHint}`} style={{ color: monument.inkGhost }}>$</span>
            </span>
          </label>
          <label className="block min-w-0">
            <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Category</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className={`mt-1 w-full min-w-0 bg-transparent ${monumentType.mono}`}
              style={{ color: monument.ink }}
              aria-label="Expense category"
              data-testid="expense-category"
            >
              {EXPENSE_CATEGORIES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="block min-w-0">
            <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Date</span>
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={`mt-1 w-full min-w-0 bg-transparent ${monumentType.mono}`}
              style={{ color: monument.ink }}
              aria-label="Expense date"
              data-testid="expense-date"
            />
          </label>
          <label className="block min-w-0">
            <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Note (optional)</span>
            <input
              type="text"
              maxLength={80}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className={`mt-1 w-full min-w-0 bg-transparent ${monumentType.mono}`}
              style={{ color: monument.ink }}
              aria-label="Expense note"
              data-testid="expense-note"
            />
          </label>
          <button
            type="submit"
            className={monumentType.actionLink}
            style={{ color: monument.action }}
            data-testid="expense-save"
          >
            Save expense
          </button>
        </form>
      )}

      <div className="mt-4 border-t pt-3" style={{ borderColor: monument.hairline }}>
        <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>This month&apos;s logged spend</p>
        <p className={`mt-1 ${monumentType.mono}`} style={{ color: monument.ink }} data-testid="cost-ledger-logged">
          {summary.loggedLabel}
        </p>
        {undo && (
          <button
            type="button"
            onClick={() => {
              undoExpense(scope, undo);
              setUndo(null);
            }}
            className={`mt-2 ${monumentType.actionLink}`}
            style={{ color: monument.action }}
            data-testid="expense-undo"
          >
            Undo delete
          </button>
        )}
        {summary.recentExpenses.length === 0 ? (
          <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkGhost }}>No expenses logged yet.</p>
        ) : (
          <ul className="mt-2" data-testid="cost-expense-list">
            {summary.recentExpenses.map((entry) => (
              <li
                key={entry.id}
                className="flex min-w-0 items-start justify-between gap-3 border-t py-2"
                style={{ borderColor: monument.hairline }}
              >
                <div className="min-w-0">
                  <p className={`truncate ${monumentType.mono}`} style={{ color: monument.ink }}>
                    {entry.category} · ${entry.amount.toFixed(2)}
                  </p>
                  <p className={`truncate ${monumentType.monoSm}`} style={{ color: monument.inkGhost }}>
                    {entry.date}{entry.note ? ` · ${entry.note}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(entry.id)}
                  className={`shrink-0 ${monumentType.actionLink}`}
                  style={{ color: monument.inkMuted }}
                  data-testid={`expense-delete-${entry.id}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
