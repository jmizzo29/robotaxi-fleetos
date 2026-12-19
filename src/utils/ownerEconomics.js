/** Owner cost assumptions and daily net. Gross is live only when Tesla revenue is trusted. */

export const DEFAULT_OWNER_COSTS = {
  autonomySubscription: 299,
  electricityRate: 0.14,
  kwhPerDay: 40,
  cleaningFee: 25,
  cleansPerMonth: 12,
  tiresMaintenance: 80,
  insurance: 210,
  financing: 0,
};

const COST_KEYS = Object.keys(DEFAULT_OWNER_COSTS);

export function sanitizeOwnerCosts(input = {}) {
  const next = { ...DEFAULT_OWNER_COSTS };
  for (const key of COST_KEYS) {
    const value = Number(input?.[key]);
    if (!Number.isFinite(value) || value < 0 || value > 100000) continue;
    next[key] = key === 'electricityRate' ? Math.round(value * 1000) / 1000 : Math.round(value * 100) / 100;
  }
  return next;
}

export function formatOwnerDollars(value) {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function dailyCostLines(costs) {
  const c = sanitizeOwnerCosts(costs);
  const perDay = (monthly) => monthly / 30;
  return [
    {
      key: 'autonomy',
      label: 'Autonomy subscription',
      detail: `${formatOwnerDollars(c.autonomySubscription)} / month ÷ 30`,
      amount: perDay(c.autonomySubscription),
    },
    {
      key: 'insurance',
      label: 'Insurance',
      detail: `${formatOwnerDollars(c.insurance)} / month ÷ 30`,
      amount: perDay(c.insurance),
    },
    {
      key: 'tires',
      label: 'Tires and maintenance',
      detail: `${formatOwnerDollars(c.tiresMaintenance)} / month ÷ 30`,
      amount: perDay(c.tiresMaintenance),
    },
    {
      key: 'financing',
      label: 'Financing',
      detail: `${formatOwnerDollars(c.financing)} / month ÷ 30`,
      amount: perDay(c.financing),
    },
    {
      key: 'cleaning',
      label: 'Cleaning',
      detail: `${formatOwnerDollars(c.cleaningFee)} × ${c.cleansPerMonth} cleans / month ÷ 30`,
      amount: perDay(c.cleaningFee * c.cleansPerMonth),
    },
    {
      key: 'electricity',
      label: 'Electricity',
      detail: `${c.kwhPerDay} kWh × ${formatOwnerDollars(c.electricityRate)} / kWh`,
      amount: c.kwhPerDay * c.electricityRate,
    },
  ];
}

export function dailyCostBreakdown(costs) {
  const lines = dailyCostLines(costs);
  const dailyTotal = lines.reduce((sum, line) => sum + line.amount, 0);
  const c = sanitizeOwnerCosts(costs);
  const formula = `Daily cost = (${formatOwnerDollars(c.autonomySubscription)} subscription + ${formatOwnerDollars(c.insurance)} insurance + ${formatOwnerDollars(c.tiresMaintenance)} tires + ${formatOwnerDollars(c.financing)} financing + ${formatOwnerDollars(c.cleaningFee)} × ${c.cleansPerMonth} cleans) ÷ 30 + (${c.kwhPerDay} kWh × ${formatOwnerDollars(c.electricityRate)} / kWh).`;
  return { costs: c, lines, dailyTotal, formula };
}

function vehicleName(vehicle) {
  return vehicle?.name || vehicle?.display_name || 'Tesla';
}

export function ownerVehicleKey(vehicle, index = 0) {
  return String(vehicle?.vin || vehicle?.id || vehicle?.name || `vehicle-${index}`);
}

/**
 * Daily net per real Tesla.
 * Live gross is used only when the fleet ledger is trusted and this car has revenue.
 * Otherwise the figure is the modeled daily cost, shown as a cost, not as earnings.
 */
export function buildFleetEconomics({
  realFleet = [],
  totalEarnings = 0,
  syncState = 'idle',
  costs,
  trusted = false,
} = {}) {
  const breakdown = dailyCostBreakdown(costs);
  const vehicles = (Array.isArray(realFleet) ? realFleet : []).filter((vehicle) => vehicle && vehicle.isReal !== false);
  const rows = vehicles.map((vehicle, index) => {
    const gross = Number(vehicle.revenue);
    const grossLive = Boolean(trusted) && Number.isFinite(gross) && gross > 0;
    const verifiedGross = grossLive ? gross : null;
    const net = grossLive ? gross - breakdown.dailyTotal : null;
    const modeledNet = grossLive ? null : -breakdown.dailyTotal;
    const asleep = /asleep|sleep|offline/i.test(String(vehicle.status || vehicle.state || ''));
    let source = 'Modeled · no live trips';
    if (syncState === 'loading') source = 'Waiting for Tesla';
    else if (grossLive) source = 'Live gross, modeled costs';
    else if (asleep) source = 'Modeled · vehicle asleep';

    return {
      key: ownerVehicleKey(vehicle, index),
      name: vehicleName(vehicle),
      vehicle,
      asleep,
      grossLive,
      verifiedGross,
      dailyCost: breakdown.dailyTotal,
      net,
      modeledNet,
      displayNet: grossLive ? net : modeledNet,
      source,
      liveNet: false,
    };
  });

  const shown = rows.filter((row) => Number.isFinite(row.displayNet));
  const fleetNet = shown.reduce((sum, row) => sum + row.displayNet, 0);
  const perVehicle = shown.length ? fleetNet / shown.length : null;
  const anyLiveGross = rows.some((row) => row.grossLive);
  const allModeled = rows.length > 0 && rows.every((row) => !row.grossLive);

  let sourceLabel = 'Connect Tesla to see a vehicle';
  if (!rows.length && syncState === 'loading') {
    sourceLabel = 'Waiting for Tesla';
  } else if (rows.length > 0 && anyLiveGross && !allModeled) {
    sourceLabel = 'Live gross, modeled costs';
  } else if (rows.length === 1) {
    sourceLabel = rows[0].source;
  } else if (rows.length > 1) {
    sourceLabel = 'Modeled · no live trips';
  }

  return {
    rows,
    breakdown,
    trusted: Boolean(trusted),
    anyLiveGross,
    allModeled,
    fleetNet: shown.length ? fleetNet : null,
    perVehicle,
    headline: rows.length > 1 ? perVehicle : (rows[0]?.displayNet ?? null),
    headlineLabel: rows.length > 1 ? 'Net per vehicle' : 'Net profit',
    sourceLabel,
    formula: breakdown.formula,
    verifiedGrossTotal: rows.reduce((sum, row) => sum + (row.verifiedGross || 0), 0),
    totalEarnings: Number(totalEarnings) || 0,
  };
}

function csvCell(value) {
  const text = value == null ? '' : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function economicsToCsv(economics, { generatedAt = new Date().toISOString() } = {}) {
  const lines = economics?.breakdown?.lines || [];
  const header = [
    'Vehicle',
    'Gross source',
    'Verified gross',
    ...lines.map((line) => `Daily ${line.label}`),
    'Daily cost',
    'Net',
    'Net source',
    'Assumptions',
  ];
  const body = (economics?.rows || []).map((row) => [
    row.name,
    row.grossLive ? 'Live Tesla revenue' : 'No live gross',
    row.grossLive ? row.verifiedGross.toFixed(2) : '',
    ...lines.map((line) => line.amount.toFixed(2)),
    row.dailyCost.toFixed(2),
    Number.isFinite(row.displayNet) ? row.displayNet.toFixed(2) : '',
    row.source,
    economics.formula,
  ]);
  const note = [[
    'Note',
    'Daily P&L for your records. Gross is live only in the Live Tesla revenue rows. Every cost is your assumption, split from a month into a 30-day day. This is not a tax form.',
  ]];
  return [
    header.map(csvCell).join(','),
    ...body.map((row) => row.map(csvCell).join(',')),
    '',
    note[0].map(csvCell).join(','),
    csvCell(`Generated ${generatedAt}`),
  ].join('\n');
}

export const COST_FIELDS = [
  { key: 'autonomySubscription', label: 'Autonomy subscription', suffix: '$ / month', step: '1' },
  { key: 'electricityRate', label: 'Electricity', suffix: '$ / kWh', step: '0.001' },
  { key: 'kwhPerDay', label: 'Energy on a typical day', suffix: 'kWh', step: '1' },
  { key: 'cleaningFee', label: 'Cleaning', suffix: '$ each visit', step: '1' },
  { key: 'cleansPerMonth', label: 'Cleaning visits', suffix: 'per month', step: '1' },
  { key: 'tiresMaintenance', label: 'Tires and maintenance', suffix: '$ / month', step: '1' },
  { key: 'insurance', label: 'Insurance', suffix: '$ / month', step: '1' },
  { key: 'financing', label: 'Financing', suffix: '$ / month', step: '1' },
];
