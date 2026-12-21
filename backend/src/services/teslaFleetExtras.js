function teslaVehicleTags(vehicle = {}) {
  return [...new Set(
    [vehicle.vin, vehicle.id_s, vehicle.id]
      .map((value) => String(value || '').trim())
      .filter(Boolean),
  )];
}

function teslaTimestampToIso(value) {
  if (value == null || value === '') return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const ms = numeric < 1e12 ? numeric * 1000 : numeric;
  const date = new Date(ms);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function sanitizeCachedVehicleData(telemetry = {}) {
  const next = { ...(telemetry || {}) };
  delete next.drive_state;
  delete next.location_data;
  delete next.media_state;
  delete next.media_info;
  return next;
}

function isCachedVehicleDataUnavailable(error) {
  const status = Number(error?.status || error?.response?.status);
  return status === 404 || status === 408 || status === 412 || status === 422 || status === 423;
}

function extractServiceHistoryRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.response)) return payload.response;
  if (Array.isArray(payload?.response?.data)) return payload.response.data;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function normalizeServiceVisit(visit = {}, detail = null) {
  const source = { ...visit, ...(detail && typeof detail === 'object' ? detail : {}) };
  const cost = source.cost && typeof source.cost === 'object'
    ? {
      currency: source.cost.currency || 'USD',
      subtotal: Number.isFinite(Number(source.cost.subtotal)) ? Number(source.cost.subtotal) : null,
      tax: Number.isFinite(Number(source.cost.tax)) ? Number(source.cost.tax) : null,
      total: Number.isFinite(Number(source.cost.total)) ? Number(source.cost.total) : null,
      paid: Number.isFinite(Number(source.cost.paid)) ? Number(source.cost.paid) : null,
      due: Number.isFinite(Number(source.cost.due)) ? Number(source.cost.due) : null,
    }
    : null;
  const workItems = Array.isArray(source.work_items)
    ? source.work_items.map((item, index) => ({
      id: item?.correction_code || `work-${index}`,
      correctionCode: item?.correction_code || null,
      description: item?.description || 'Service work',
      payType: item?.pay_type || null,
    }))
    : [];

  return {
    id: source.service_visit_id || source.id || null,
    status: source.status || null,
    visitType: source.visit_type || source.visitType || null,
    completedAt: source.completed_at || source.completedAt || null,
    locationName: source.service_center_name || source.location_name || null,
    workItems,
    cost,
    customerPaid: cost?.paid ?? cost?.total ?? null,
  };
}

function visitCanIncludeInvoice(visit = {}) {
  const status = String(visit.status || '').toLowerCase();
  const visitType = String(visit.visitType || visit.visit_type || '').toLowerCase();
  return status === 'delivered' && ['service_center', 'mobile', 'body_shop'].includes(visitType);
}

const TESLA_VIRTUAL_KEY_REQUIRED_MESSAGE = 'Direct charging commands need Tesla virtual-key pairing, which is planned next. OwnerFleet did not send this command. Charge state, billed sessions, and fleet net profit still work without it.';

module.exports = {
  teslaVehicleTags,
  teslaTimestampToIso,
  sanitizeCachedVehicleData,
  isCachedVehicleDataUnavailable,
  extractServiceHistoryRows,
  normalizeServiceVisit,
  visitCanIncludeInvoice,
  TESLA_VIRTUAL_KEY_REQUIRED_MESSAGE,
};
