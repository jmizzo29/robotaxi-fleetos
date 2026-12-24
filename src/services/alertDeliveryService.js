import { fetchApiJson, getApiBase, readJsonResponse } from './apiClient';
import { getAuthToken } from './authTokenStore';

export async function sendTestAlertEmail(email) {
  const token = await getAuthToken();
  const response = await fetch(`${getApiBase()}/alerts/test`, {
    method: 'POST',
    cache: 'no-store',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ email }),
  });
  const data = await readJsonResponse(response, {
    ok: false,
    reason: 'Could not reach the alert server. Try again.',
  });
  return {
    status: response.status,
    ...data,
  };
}

export async function evaluateEmailAlerts(payload) {
  const token = await getAuthToken();
  const response = await fetch(`${getApiBase()}/alerts/evaluate`, {
    method: 'POST',
    cache: 'no-store',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  return readJsonResponse(response, { ok: false, alerts: [], dispatched: 0 });
}

export async function getEmailAlertPrefs() {
  return fetchApiJson('/alerts/prefs');
}

export async function saveEmailAlertPrefs(payload) {
  return fetchApiJson('/alerts/prefs', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
