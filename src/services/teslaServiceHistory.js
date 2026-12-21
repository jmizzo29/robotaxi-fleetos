import { fetchApiJson } from './apiClient';

export async function getTeslaServiceHistory(vin) {
  if (!vin) {
    throw new Error('A Tesla VIN is required to load service history.');
  }
  return fetchApiJson(`/vehicles/${encodeURIComponent(vin)}/service_history`);
}

export function formatServiceMoney(amount, currency = 'USD') {
  if (!Number.isFinite(Number(amount))) return 'Cost not returned';
  return Number(amount).toLocaleString('en-US', {
    style: 'currency',
    currency: currency || 'USD',
  });
}

export function formatServiceVisitTime(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function visitTypeLabel(visitType) {
  const value = String(visitType || '').replace(/_/g, ' ');
  return value ? value.replace(/\b\w/g, (char) => char.toUpperCase()) : 'Service visit';
}
