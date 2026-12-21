/** Normalize Tesla Fleet API service_history list and visit payloads. */

export const SERVICE_HISTORY_UNAVAILABLE_MESSAGE = 'Tesla service history is temporarily unavailable. Existing Tesla connection and fleet data are unchanged.';
export const SERVICE_HISTORY_NO_START_DATE_MESSAGE = 'Tesla has no ownership start date on file for this vehicle, so service history cannot be shown yet.';
export const SERVICE_HISTORY_MISSING_SCOPE_MESSAGE = 'Tesla service history needs vehicle data permission. Connect Tesla again to grant it. The app is not broken.';

export function extractServiceHistoryRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.response)) return payload.response;
  if (Array.isArray(payload?.response?.data)) return payload.response.data;
  if (Array.isArray(payload?.response?.visits)) return payload.response.visits;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.visits)) return payload.visits;
  return [];
}

export function extractServiceHistoryPagination(payload) {
  return payload?.pagination || payload?.response?.pagination || {};
}

function firstString(...values) {
  for (const value of values) {
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return null;
}

function firstNumber(...values) {
  for (const value of values) {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return numeric;
  }
  return null;
}

export function visitCanIncludeInvoice(visit = {}) {
  const status = String(visit.status || '').toLowerCase();
  const visitType = String(visit.visit_type || visit.visitType || '').toLowerCase();
  return status === 'delivered' && ['service_center', 'mobile', 'body_shop'].includes(visitType);
}

export function normalizeServiceCost(cost) {
  if (!cost || typeof cost !== 'object') return null;
  const total = firstNumber(cost.total, cost.paid, cost.subtotal);
  if (total == null && firstNumber(cost.subtotal, cost.tax, cost.paid, cost.due) == null) {
    return null;
  }
  return {
    currency: firstString(cost.currency, 'USD'),
    subtotal: firstNumber(cost.subtotal),
    tax: firstNumber(cost.tax),
    total: firstNumber(cost.total),
    paid: firstNumber(cost.paid),
    due: firstNumber(cost.due),
  };
}

export function normalizeWorkItems(items) {
  if (!Array.isArray(items)) return [];
  return items.map((item, index) => ({
    id: firstString(item?.correction_code, item?.id, `work-${index}`),
    correctionCode: firstString(item?.correction_code, item?.correctionCode),
    description: firstString(item?.description, item?.name, 'Service work'),
    payType: firstString(item?.pay_type, item?.payType),
  }));
}

export function normalizeServiceVisit(visit = {}, detail = null) {
  const source = { ...visit, ...(detail && typeof detail === 'object' ? detail : {}) };
  const cost = normalizeServiceCost(source.cost);
  return {
    id: firstString(source.service_visit_id, source.serviceVisitId, source.id),
    status: firstString(source.status),
    visitType: firstString(source.visit_type, source.visitType),
    completedAt: firstString(source.completed_at, source.completedAt),
    startedAt: firstString(source.started_at, source.startedAt, source.created_at),
    locationName: firstString(
      source.service_center_name,
      source.location_name,
      source.locationName,
      source.site_name,
    ),
    workItems: normalizeWorkItems(source.work_items || source.workItems),
    cost,
    customerPaid: cost?.paid ?? cost?.total ?? null,
  };
}

export function summarizeServiceHistory(visits = []) {
  const paidTotal = visits.reduce((sum, visit) => {
    if (visit?.customerPaid == null || visit?.customerPaid === '') return sum;
    const amount = Number(visit.customerPaid);
    return Number.isFinite(amount) ? sum + amount : sum;
  }, 0);
  const withCost = visits.filter((visit) => (
    visit?.customerPaid != null && visit?.customerPaid !== '' && Number.isFinite(Number(visit.customerPaid))
  )).length;
  return {
    visitCount: visits.length,
    visitsWithCost: withCost,
    paidTotal: withCost > 0 ? Math.round(paidTotal * 100) / 100 : null,
  };
}

export function classifyServiceHistoryError(error) {
  const status = Number(error?.status);
  const text = `${error?.message || ''} ${error?.code || ''} ${JSON.stringify(error?.body || {})}`.toLowerCase();

  if (status === 401) {
    return { status: 401, error: 'TESLA_LOGIN_REQUIRED', message: error.message };
  }
  if (status === 403 && (text.includes('scope') || text.includes('permission'))) {
    return { status: 403, error: 'MISSING_VEHICLE_DATA_SCOPE', message: SERVICE_HISTORY_MISSING_SCOPE_MESSAGE };
  }
  if (status === 403) {
    return { status: 200, error: 'SERVICE_HISTORY_NO_START_DATE', message: SERVICE_HISTORY_NO_START_DATE_MESSAGE, available: false };
  }
  if (status === 404 || status === 408 || status === 412) {
    return { status: 200, error: 'SERVICE_HISTORY_UNAVAILABLE', message: SERVICE_HISTORY_UNAVAILABLE_MESSAGE, available: false };
  }
  if (status === 503) {
    return { status: 200, error: 'SERVICE_HISTORY_UNAVAILABLE', message: SERVICE_HISTORY_UNAVAILABLE_MESSAGE, available: false };
  }
  return {
    status: status && status >= 400 && status < 500 ? status : 502,
    error: 'TESLA_SERVICE_HISTORY_UNAVAILABLE',
    message: error?.message || SERVICE_HISTORY_UNAVAILABLE_MESSAGE,
  };
}
