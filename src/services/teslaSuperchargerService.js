import { getApiBase, readJsonResponse } from './apiClient';
import { getAuthToken } from './authTokenStore';
import {
  MISSING_CHARGING_HISTORY_REASON,
  PREVIEW_IMPORT_REASON,
} from '../utils/teslaSuperchargerBilling';

export async function importTeslaSuperchargerBills({ vin } = {}) {
  const token = await getAuthToken();
  const params = new URLSearchParams();
  if (vin && vin !== 'fleet') params.set('vin', vin);
  const query = params.toString();
  const response = await fetch(`${getApiBase()}/tesla/charging-history${query ? `?${query}` : ''}`, {
    cache: 'no-store',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await readJsonResponse(response, {});

  if (data?.needsReconnect || response.status === 401 || response.status === 403) {
    return {
      ok: false,
      needsReconnect: true,
      reason: data.reason || MISSING_CHARGING_HISTORY_REASON,
      expenses: [],
    };
  }

  if (!response.ok || data?.ok === false) {
    return {
      ok: false,
      needsReconnect: false,
      reason: data.reason || data.message || 'Tesla charging history is unavailable right now. No bills were imported.',
      expenses: [],
    };
  }

  return {
    ok: true,
    expenses: Array.isArray(data.expenses) ? data.expenses : [],
    count: Number(data.count) || 0,
  };
}

export function previewImportResult() {
  return {
    ok: false,
    needsReconnect: true,
    reason: PREVIEW_IMPORT_REASON,
    expenses: [],
  };
}
