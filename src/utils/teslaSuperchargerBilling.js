/**
 * Normalize Tesla Fleet API charging history into ledger expense items.
 * Uses only billed amounts Tesla actually returned. Never invents Supercharger dollars.
 */

export const SUPERCHARGER_IMPORT_CATEGORY = 'Charging';
export const MISSING_CHARGING_HISTORY_REASON =
  'Supercharger bills need Tesla charging permission. Connect Tesla again to grant vehicle_charging_cmds. OwnerFleet did not invent any bills.';
export const TESLA_NOT_CONNECTED_REASON =
  'Connect Tesla to import real Supercharger bills. Preview never fabricates charging costs.';
export const PREVIEW_IMPORT_REASON =
  'Import Supercharger bills needs a live Tesla connection. Preview does not invent charging costs.';

function firstNumber(...values) {
  for (const value of values) {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return numeric;
  }
  return null;
}

function firstString(...values) {
  for (const value of values) {
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return null;
}

export function extractChargingHistoryRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.response)) return payload.response;
  if (Array.isArray(payload?.response?.data)) return payload.response.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.sessions)) return payload.sessions;
  return [];
}

export function chargingHistoryHasMore(payload) {
  return payload?.hasMoreData === true
    || payload?.response?.hasMoreData === true
    || payload?.data?.hasMoreData === true;
}

function feeAmount(fee) {
  return firstNumber(fee?.totalDue, fee?.feeTotal, fee?.amountDue, fee?.netDue, fee?.feeUntaxed, fee?.amount);
}

export function billedAmountFromSession(session) {
  const fees = Array.isArray(session?.fees) ? session.fees : [];
  if (fees.length) {
    const total = fees.reduce((sum, fee) => sum + (feeAmount(fee) || 0), 0);
    if (total > 0) {
      return {
        amount: Math.round(total * 100) / 100,
        currency: firstString(fees.find((fee) => feeAmount(fee) > 0)?.currencyCode, fees[0]?.currencyCode, session?.currencyCode, 'USD'),
      };
    }
    return { amount: 0, currency: firstString(fees[0]?.currencyCode, session?.currencyCode, 'USD') };
  }

  const amount = firstNumber(
    session?.totalDue,
    session?.feeTotal,
    session?.billedAmount,
    session?.cost,
    session?.chargeCost,
  );
  if (!Number.isFinite(amount)) return null;
  return {
    amount: Math.round(amount * 100) / 100,
    currency: firstString(session?.currencyCode, session?.currency, 'USD'),
  };
}

export function energyKwhFromSession(session) {
  const fees = Array.isArray(session?.fees) ? session.fees : [];
  const chargingFee = fees.find((fee) => String(fee?.uom || '').toLowerCase() === 'kwh')
    || fees.find((fee) => String(fee?.feeType || '').toUpperCase() === 'CHARGING');
  return firstNumber(
    chargingFee?.usageBase,
    session?.energyAdded,
    session?.energy_added,
    session?.kwh,
    session?.energyAddedKwh,
    session?.chargeEnergyAdded,
  );
}

export function isoDateFromChargeTime(value) {
  const text = String(value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

export function sessionExternalId(session, fallbackVin = null) {
  return firstString(
    session?.sessionId,
    session?.chargeSessionId,
    session?.id,
    session?.session_id,
    fallbackVin && (session?.chargeStartDateTime || session?.chargeStopDateTime)
      ? `${fallbackVin}-${session.chargeStartDateTime || session.chargeStopDateTime}`
      : null,
  );
}

export function normalizeSuperchargerBill(session, fallbackVin = null) {
  if (!session || typeof session !== 'object') return null;
  const billed = billedAmountFromSession(session);
  if (!billed || !(billed.amount > 0)) return null;

  const externalId = sessionExternalId(session, fallbackVin);
  if (!externalId) return null;

  const startedAt = firstString(
    session.chargeStartDateTime,
    session.startDateTime,
    session.startedAt,
    session.chargeStartTime,
  );
  const date = isoDateFromChargeTime(startedAt);
  if (!date) return null;

  const location = firstString(
    session.siteLocationName,
    session.chargingSiteName,
    session.locationName,
    session.chargerName,
  );
  const kwh = energyKwhFromSession(session);
  const vin = firstString(session.vin, fallbackVin);
  const kwhLabel = Number.isFinite(kwh) ? `${Number(kwh).toFixed(1)} kWh` : null;
  const note = [location, kwhLabel].filter(Boolean).join(' · ').slice(0, 80);

  return {
    externalId,
    date,
    amount: billed.amount,
    category: SUPERCHARGER_IMPORT_CATEGORY,
    location: location || null,
    kwh: Number.isFinite(kwh) ? kwh : null,
    vin: vin || null,
    note: note || 'Supercharger session',
    currency: billed.currency || 'USD',
    startedAt,
  };
}

function billSortTime(bill) {
  const started = Date.parse(bill?.startedAt || '');
  if (Number.isFinite(started)) return started;
  const day = Date.parse(bill?.date || '');
  return Number.isFinite(day) ? day : 0;
}

export function sortSuperchargerBillsNewestFirst(bills = []) {
  return [...(Array.isArray(bills) ? bills : [])].sort((a, b) => billSortTime(b) - billSortTime(a));
}

export function normalizeSuperchargerBills(payload, fallbackVin = null) {
  const seen = new Set();
  const bills = [];
  for (const row of extractChargingHistoryRows(payload)) {
    const bill = normalizeSuperchargerBill(row, fallbackVin);
    if (!bill) continue;
    if (seen.has(bill.externalId)) continue;
    seen.add(bill.externalId);
    bills.push(bill);
  }
  return bills;
}

export function expenseIdForBill(externalId) {
  return `sc-${String(externalId || '').trim()}`;
}

export function existingBillKeys(expenses = []) {
  const keys = new Set();
  for (const entry of Array.isArray(expenses) ? expenses : []) {
    if (entry?.externalId) keys.add(String(entry.externalId));
    if (entry?.id) keys.add(String(entry.id));
    if (entry?.id && String(entry.id).startsWith('sc-')) keys.add(String(entry.id).slice(3));
  }
  return keys;
}

export function dedupeImportedBills(existingExpenses = [], incomingBills = []) {
  const seen = existingBillKeys(existingExpenses);
  const fresh = [];
  for (const bill of Array.isArray(incomingBills) ? incomingBills : []) {
    const externalId = String(bill?.externalId || '').trim();
    if (!externalId) continue;
    if (!(Number(bill.amount) > 0)) continue;
    if (seen.has(externalId) || seen.has(expenseIdForBill(externalId))) continue;
    seen.add(externalId);
    seen.add(expenseIdForBill(externalId));
    fresh.push(bill);
  }
  return fresh;
}

export function formatImportedBillsStatus({ importedCount = 0, importedTotal = 0 } = {}) {
  if (importedCount <= 0) return 'No new Supercharger bills found';
  const dollars = Number(importedTotal).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const noun = importedCount === 1 ? 'bill' : 'bills';
  return `Imported ${importedCount} Supercharger ${noun} (${dollars})`;
}

export function missingChargingHistoryPayload(reason = MISSING_CHARGING_HISTORY_REASON) {
  return {
    ok: false,
    needsReconnect: true,
    reason,
  };
}
