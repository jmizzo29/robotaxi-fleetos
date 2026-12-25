/** Personal monthly cost ledger and daily break-even. Not Tesla billing or ride revenue. */

import { formatOwnerDollars } from './ownerEconomics';
import { CYBERCAB_AUTONOMY_MONTHLY, CYBERCAB_PURCHASE_PRICE } from './unitEconomics';

export const FSD_SUBSCRIPTION_MONTHLY = 99;
export const CYBERCAB_SUBSCRIPTION_MONTHLY = CYBERCAB_AUTONOMY_MONTHLY;
export const COST_LEDGER_DAYS_PER_MONTH = 30;
export const COST_LEDGER_HONESTY =
  'Entered monthly costs for this car, plus logged or imported Supercharger bills. Not Robotaxi fares.';
export const COST_LEDGER_PLANNING_LABEL =
  'Sample / planning mode — example numbers stay on this device until you save your own.';

export const COST_LEDGER_FIELDS = [
  { key: 'loanLeaseMonthly', label: 'Loan / lease payment', suffix: '$ / mo' },
  { key: 'insuranceMonthly', label: 'Insurance', suffix: '$ / mo' },
  { key: 'subscriptionMonthly', label: 'FSD / Cybercab subscription', suffix: '$ / mo' },
  { key: 'chargingMonthly', label: 'Charging / electricity baseline', suffix: '$ / mo' },
  { key: 'maintenanceMonthly', label: 'Maintenance, tires & cleaning', suffix: '$ / mo' },
];

export const SUBSCRIPTION_PRESETS = [
  { id: 'zero', label: '$0', amount: 0 },
  { id: 'fsd', label: '$99 FSD', amount: FSD_SUBSCRIPTION_MONTHLY },
  { id: 'cybercab', label: '$299 Cybercab', amount: CYBERCAB_SUBSCRIPTION_MONTHLY },
];

export const EXPENSE_CATEGORIES = [
  'Charging',
  'Cleaning',
  'Tires & Maintenance',
  'Insurance',
  'Other',
];

export const EMPTY_COST_BASELINE = {
  loanLeaseMonthly: 0,
  insuranceMonthly: 0,
  subscriptionMonthly: 0,
  chargingMonthly: 0,
  maintenanceMonthly: 0,
  monthlyMiles: 0,
};

/** Example 60-month payment on the published $29,990 Cybercab price at 6% APR. */
export function exampleCybercabLoanMonthly(
  principal = CYBERCAB_PURCHASE_PRICE,
  annualRate = 0.06,
  months = 60,
) {
  const monthlyRate = annualRate / 12;
  const growth = (1 + monthlyRate) ** months;
  const payment = principal * ((monthlyRate * growth) / (growth - 1));
  return Math.round(payment);
}

export const CYBERCAB_EXAMPLE_LOAN_MONTHLY = exampleCybercabLoanMonthly();

export const CYBERCAB_BASELINE_PRESET = {
  loanLeaseMonthly: CYBERCAB_EXAMPLE_LOAN_MONTHLY,
  insuranceMonthly: 210,
  subscriptionMonthly: CYBERCAB_SUBSCRIPTION_MONTHLY,
  chargingMonthly: 168,
  maintenanceMonthly: 380,
  monthlyMiles: 0,
};

export const CYBERCAB_BASELINE_LABEL =
  `Example Cybercab baseline · $${CYBERCAB_PURCHASE_PRICE.toLocaleString('en-US')} financed at about $${CYBERCAB_EXAMPLE_LOAN_MONTHLY}/mo, plus $${CYBERCAB_SUBSCRIPTION_MONTHLY}/mo subscription. Planning estimate, not your bill.`;

function clampMoney(value, fallback = 0) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return fallback;
  return Math.round(Math.min(100000, number) * 100) / 100;
}

export function sanitizeCostBaseline(input = {}) {
  return {
    loanLeaseMonthly: clampMoney(input.loanLeaseMonthly, EMPTY_COST_BASELINE.loanLeaseMonthly),
    insuranceMonthly: clampMoney(input.insuranceMonthly, EMPTY_COST_BASELINE.insuranceMonthly),
    subscriptionMonthly: clampMoney(input.subscriptionMonthly, EMPTY_COST_BASELINE.subscriptionMonthly),
    chargingMonthly: clampMoney(input.chargingMonthly, EMPTY_COST_BASELINE.chargingMonthly),
    maintenanceMonthly: clampMoney(input.maintenanceMonthly, EMPTY_COST_BASELINE.maintenanceMonthly),
    monthlyMiles: clampMiles(input.monthlyMiles, EMPTY_COST_BASELINE.monthlyMiles),
  };
}

function clampMiles(value, fallback = 0) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return fallback;
  return Math.round(Math.min(100000, number));
}

export function todayIsoDate(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function monthKeyFromDate(isoDate) {
  return String(isoDate || '').slice(0, 7);
}

export function sanitizeExpenseCategory(value) {
  return EXPENSE_CATEGORIES.includes(value) ? value : 'Other';
}

export function sanitizeExpense(input = {}, { now = new Date() } = {}) {
  const amount = clampMoney(input.amount, 0);
  if (amount <= 0) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(input.date || ''))
    ? String(input.date)
    : todayIsoDate(now);
  const note = String(input.note || '').trim().slice(0, 80);
  const externalId = String(input.externalId || '').trim().slice(0, 80) || null;
  const kwh = Number(input.kwh);
  return {
    id: String(input.id || (externalId ? `sc-${externalId}` : `exp-${date}-${Math.random().toString(16).slice(2, 8)}`)),
    amount,
    category: sanitizeExpenseCategory(input.category),
    date,
    note,
    createdAt: String(input.createdAt || now.toISOString()),
    ...(externalId ? { externalId } : {}),
    ...(input.location ? { location: String(input.location).trim().slice(0, 80) } : {}),
    ...(Number.isFinite(kwh) && kwh > 0 ? { kwh } : {}),
    ...(input.vin ? { vin: String(input.vin).trim().slice(0, 32) } : {}),
  };
}

export function sanitizeExpenses(input = [], options) {
  if (!Array.isArray(input)) return [];
  return input
    .map((entry) => sanitizeExpense(entry, options))
    .filter(Boolean)
    .slice(0, 200);
}

export function fixedMonthlyCost(baseline) {
  const clean = sanitizeCostBaseline(baseline);
  return COST_LEDGER_FIELDS.reduce((sum, field) => sum + clean[field.key], 0);
}

export function expensesInMonth(expenses, monthKey) {
  return sanitizeExpenses(expenses).filter((entry) => monthKeyFromDate(entry.date) === monthKey);
}

export function loggedSpendForMonth(expenses, monthKey) {
  return expensesInMonth(expenses, monthKey).reduce((sum, entry) => sum + entry.amount, 0);
}

export function costPerMile(monthlyCost, monthlyMiles) {
  const cost = Number(monthlyCost);
  const miles = Number(monthlyMiles);
  if (!Number.isFinite(cost) || !Number.isFinite(miles) || miles <= 0) return null;
  return Math.round((cost / miles) * 100) / 100;
}

export function formatCostPerMile(value) {
  if (value == null || value === '') return null;
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  return `$${amount.toFixed(2)}/mi`;
}

export function resolveMonthlyMiles({ enteredMiles = 0, derivedMiles = null } = {}) {
  const entered = Number(enteredMiles);
  if (Number.isFinite(entered) && entered > 0) return Math.round(entered);
  const derived = Number(derivedMiles);
  if (Number.isFinite(derived) && derived > 0) return Math.round(derived);
  return 0;
}

export function buildBreakEvenSummary({
  baseline,
  expenses = [],
  now = new Date(),
  derivedMonthlyMiles = null,
} = {}) {
  const cleanBaseline = sanitizeCostBaseline(baseline);
  const monthKey = monthKeyFromDate(todayIsoDate(now));
  const monthExpenses = expensesInMonth(expenses, monthKey)
    .slice()
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt)));
  const fixedMonthly = fixedMonthlyCost(cleanBaseline);
  const loggedMonthly = monthExpenses.reduce((sum, entry) => sum + entry.amount, 0);
  const monthlyCost = Math.round((fixedMonthly + loggedMonthly) * 100) / 100;
  const dailyBreakEven = Math.round((monthlyCost / COST_LEDGER_DAYS_PER_MONTH) * 100) / 100;
  const annualizedCost = Math.round(monthlyCost * 12 * 100) / 100;
  const monthlyMiles = resolveMonthlyMiles({
    enteredMiles: cleanBaseline.monthlyMiles,
    derivedMiles: derivedMonthlyMiles,
  });
  const perMile = costPerMile(monthlyCost, monthlyMiles);

  return {
    baseline: cleanBaseline,
    monthKey,
    monthExpenses,
    recentExpenses: sanitizeExpenses(expenses)
      .slice()
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 8),
    fixedMonthly,
    loggedMonthly,
    monthlyCost,
    dailyBreakEven,
    annualizedCost,
    monthlyMiles,
    monthlyMilesSource: cleanBaseline.monthlyMiles > 0 ? 'entered' : (monthlyMiles > 0 ? 'odometer' : null),
    costPerMile: perMile,
    costPerMileLabel: formatCostPerMile(perMile),
    monthlyLabel: formatOwnerDollars(monthlyCost),
    dailyLabel: formatOwnerDollars(dailyBreakEven),
    annualizedLabel: formatOwnerDollars(annualizedCost),
    loggedLabel: formatOwnerDollars(loggedMonthly),
    honesty: COST_LEDGER_HONESTY,
    dailyCopy: `${formatOwnerDollars(dailyBreakEven)}/day net needed to break even`,
  };
}

export function baselineHasEnteredCosts(baseline) {
  return fixedMonthlyCost(baseline) > 0;
}

export function applySubscriptionPreset(baseline, amount) {
  return sanitizeCostBaseline({
    ...sanitizeCostBaseline(baseline),
    subscriptionMonthly: amount,
  });
}

export function applyCybercabBaselinePreset() {
  return sanitizeCostBaseline(CYBERCAB_BASELINE_PRESET);
}

export function vehicleLedgerScopes(vehicles = []) {
  const cars = (Array.isArray(vehicles) ? vehicles : [])
    .filter((vehicle) => vehicle && vehicle.isReal !== false)
    .map((vehicle, index) => ({
      key: String(vehicle.vin || vehicle.id || `vehicle-${index}`),
      name: vehicle.name || vehicle.display_name || 'Tesla',
    }));
  if (cars.length <= 1) {
    return cars.length === 1
      ? [{ key: cars[0].key, name: cars[0].name }]
      : [{ key: 'fleet', name: 'This car' }];
  }
  return [{ key: 'fleet', name: 'All cars' }, ...cars];
}

export function formatTodayBreakEvenLine(summary, configured) {
  if (!configured) return 'Set up monthly costs';
  return `${summary.monthlyLabel}/mo · ${summary.dailyLabel}/day to break even`;
}
