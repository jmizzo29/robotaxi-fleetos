import { getSession, teslaRequestForSession } from '../../../_lib/auth.js';
import {
  SERVICE_HISTORY_UNAVAILABLE_MESSAGE,
  classifyServiceHistoryError,
  extractServiceHistoryPagination,
  extractServiceHistoryRows,
  normalizeServiceVisit,
  summarizeServiceHistory,
  visitCanIncludeInvoice,
} from '../../../_lib/teslaServiceHistory.js';
import { teslaVehicleTags } from '../../../_lib/teslaVehicleTelemetry.js';

const DEFAULT_FLEET_API_BASE = process.env.TESLA_API_BASE || 'https://fleet-api.prd.na.vn.cloud.tesla.com';
const DETAIL_LIMIT = 8;

async function teslaGet(req, res, path, params) {
  return teslaRequestForSession(req, res, path, {
    baseURL: DEFAULT_FLEET_API_BASE,
    params,
  });
}

async function fetchHistoryPage(req, res, vin, page) {
  const tags = teslaVehicleTags({ vin });
  let lastError = null;
  for (const tag of tags) {
    try {
      return await teslaGet(req, res, `/api/1/vehicles/${encodeURIComponent(tag)}/service_history`, {
        per_page: 20,
        page,
      });
    } catch (error) {
      lastError = error;
      if (Number(error?.status) !== 404) throw error;
    }
  }
  throw lastError;
}

async function fetchVisitDetail(req, res, vin, visitId) {
  try {
    const payload = await teslaGet(
      req,
      res,
      `/api/1/vehicles/${encodeURIComponent(vin)}/service_history/${encodeURIComponent(visitId)}`,
    );
    return payload.response || payload;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const vin = req.query?.vin;
  if (!vin) {
    res.status(400).json({ error: 'TESLA_VEHICLE_MISSING', message: 'A Tesla VIN is required.' });
    return;
  }

  try {
    const session = await getSession(req, res, { create: false });
    if (!session) {
      res.status(401).json({ error: 'LOGIN_REQUIRED', message: 'Sign in before reading Tesla service history.' });
      return;
    }

    const visits = [];
    const seen = new Set();
    let page = 1;
    let next = true;

    while (next && page <= 3) {
      const payload = await fetchHistoryPage(req, res, vin, page);
      const rows = extractServiceHistoryRows(payload);
      for (const row of rows) {
        const id = String(row?.service_visit_id || row?.id || '');
        if (id && seen.has(id)) continue;
        if (id) seen.add(id);
        visits.push(row);
      }
      const pagination = extractServiceHistoryPagination(payload);
      next = Boolean(pagination.next);
      page += 1;
      if (!rows.length) break;
    }

    const detailed = [];
    let detailsFetched = 0;
    for (const visit of visits) {
      const normalizedBase = normalizeServiceVisit(visit);
      if (detailsFetched < DETAIL_LIMIT && visitCanIncludeInvoice(normalizedBase) && normalizedBase.id) {
        const detail = await fetchVisitDetail(req, res, vin, normalizedBase.id);
        detailed.push(normalizeServiceVisit(visit, detail));
        detailsFetched += 1;
      } else {
        detailed.push(normalizedBase);
      }
    }

    res.status(200).json({
      visits: detailed,
      summary: summarizeServiceHistory(detailed),
      available: true,
    });
  } catch (error) {
    const classified = classifyServiceHistoryError(error);
    if (classified.status === 200) {
      res.status(200).json({
        visits: [],
        summary: summarizeServiceHistory([]),
        available: false,
        error: classified.error,
        message: classified.message || SERVICE_HISTORY_UNAVAILABLE_MESSAGE,
      });
      return;
    }
    res.status(classified.status).json({
      error: classified.error,
      message: classified.message,
      visits: [],
    });
  }
}
