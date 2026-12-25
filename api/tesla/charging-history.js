import { getSession, getTeslaScopeStatusForSession, teslaRequestForSession } from '../_lib/auth.js';
import {
  MISSING_CHARGING_HISTORY_REASON,
  TESLA_NOT_CONNECTED_REASON,
  chargingHistoryHasMore,
  missingChargingHistoryPayload,
  normalizeSuperchargerBills,
  sortSuperchargerBillsNewestFirst,
} from '../../src/utils/teslaSuperchargerBilling.js';
import { isMissingChargingScopeError } from '../_lib/teslaScopes.js';

const DEFAULT_FLEET_API_BASE = process.env.TESLA_API_BASE || 'https://fleet-api.prd.na.vn.cloud.tesla.com';
const HISTORY_LOOKBACK_MS = 90 * 24 * 60 * 60 * 1000;
const PAGE_SIZE = 50;
const MAX_PAGES = 4;

function reconnect(res, status, reason) {
  res.status(status).json(missingChargingHistoryPayload(reason));
}

async function fetchHistoryPages(req, res, { vin, startTime, endTime }) {
  const rows = [];
  for (let pageNo = 1; pageNo <= MAX_PAGES; pageNo += 1) {
    const payload = await teslaRequestForSession(req, res, '/api/1/dx/charging/history', {
      baseURL: DEFAULT_FLEET_API_BASE,
      params: {
        vin: vin || undefined,
        startTime,
        endTime,
        pageNo,
        pageSize: PAGE_SIZE,
      },
    });
    const bills = normalizeSuperchargerBills(payload, vin || null);
    rows.push(...bills);
    if (!chargingHistoryHasMore(payload)) break;
  }
  return rows;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ ok: false, error: 'METHOD_NOT_ALLOWED', reason: 'Send a GET request to import Supercharger bills.' });
    return;
  }

  try {
    const session = await getSession(req, res, { create: false });
    if (!session) {
      reconnect(res, 401, 'Sign in and connect Tesla to import real Supercharger bills.');
      return;
    }

    const scopes = await getTeslaScopeStatusForSession(req, res);
    if (!scopes.connected) {
      reconnect(res, 401, TESLA_NOT_CONNECTED_REASON);
      return;
    }
    if (!scopes.hasChargingCmds) {
      reconnect(res, 403, MISSING_CHARGING_HISTORY_REASON);
      return;
    }

    const vin = String(req.query?.vin || '').trim() || null;
    const endTime = new Date().toISOString();
    const startTime = new Date(Date.now() - HISTORY_LOOKBACK_MS).toISOString();

    let vins = vin ? [vin] : [];
    if (!vins.length) {
      const vehiclesPayload = await teslaRequestForSession(req, res, '/api/1/vehicles', {
        baseURL: DEFAULT_FLEET_API_BASE,
      });
      vins = (vehiclesPayload.response || [])
        .map((vehicle) => String(vehicle?.vin || '').trim())
        .filter(Boolean);
    }

    const collected = [];
    if (vins.length) {
      for (const vehicleVin of vins) {
        const bills = await fetchHistoryPages(req, res, { vin: vehicleVin, startTime, endTime });
        collected.push(...bills);
      }
    } else {
      collected.push(...await fetchHistoryPages(req, res, { vin: null, startTime, endTime }));
    }

    const seen = new Set();
    const expenses = [];
    for (const bill of sortSuperchargerBillsNewestFirst(collected)) {
      if (!bill?.externalId || seen.has(bill.externalId)) continue;
      seen.add(bill.externalId);
      expenses.push(bill);
    }

    res.status(200).json({
      ok: true,
      expenses,
      count: expenses.length,
      hasChargingCmds: true,
    });
  } catch (error) {
    if (isMissingChargingScopeError(error) || Number(error?.status) === 403) {
      reconnect(res, 403, MISSING_CHARGING_HISTORY_REASON);
      return;
    }
    if (Number(error?.status) === 401) {
      reconnect(res, 401, error.code === 'TESLA_NOT_CONNECTED'
        ? TESLA_NOT_CONNECTED_REASON
        : 'Tesla sign-in expired. Connect Tesla again to import Supercharger bills.');
      return;
    }

    res.status(error.status || 502).json({
      ok: false,
      needsReconnect: false,
      reason: error.message || 'Tesla charging history is unavailable right now. No bills were imported.',
    });
  }
}
