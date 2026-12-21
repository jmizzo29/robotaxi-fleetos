import { describe, expect, it } from 'vitest';
import {
  classifyServiceHistoryError,
  extractServiceHistoryRows,
  normalizeServiceVisit,
  summarizeServiceHistory,
  visitCanIncludeInvoice,
} from './teslaServiceHistory.js';

describe('Tesla service history normalization', () => {
  it('reads visits from Tesla response wrappers', () => {
    expect(extractServiceHistoryRows({
      response: [{ service_visit_id: 'v1', status: 'delivered' }],
    })).toHaveLength(1);
  });

  it('normalizes invoice cost only when Tesla returns it', () => {
    const visit = normalizeServiceVisit({
      service_visit_id: 'visit-9',
      status: 'delivered',
      visit_type: 'service_center',
      completed_at: '2026-11-02T15:04:00Z',
    }, {
      work_items: [{ correction_code: '123', description: 'Cabin filter', pay_type: 'customer_pay' }],
      cost: { currency: 'USD', subtotal: 80, tax: 6, total: 86, paid: 86, due: 0 },
    });

    expect(visit.id).toBe('visit-9');
    expect(visit.workItems[0].description).toBe('Cabin filter');
    expect(visit.customerPaid).toBe(86);
    expect(summarizeServiceHistory([visit]).paidTotal).toBe(86);
  });

  it('does not invent cost when Tesla returns null', () => {
    const visit = normalizeServiceVisit({
      service_visit_id: 'visit-w',
      status: 'delivered',
      visit_type: 'mobile',
    }, { work_items: [], cost: null });
    expect(visit.cost).toBeNull();
    expect(visit.customerPaid).toBeNull();
    expect(summarizeServiceHistory([visit]).paidTotal).toBeNull();
  });

  it('fetches invoice details only for delivered shop visits', () => {
    expect(visitCanIncludeInvoice({ status: 'delivered', visitType: 'service_center' })).toBe(true);
    expect(visitCanIncludeInvoice({ status: 'diverted', visitType: 'service_center' })).toBe(false);
    expect(visitCanIncludeInvoice({ status: 'delivered', visitType: 'collision_partner' })).toBe(false);
  });

  it('treats missing start date and temporary outages as empty history', () => {
    expect(classifyServiceHistoryError({ status: 403, message: 'no start date' }).status).toBe(200);
    expect(classifyServiceHistoryError({ status: 503, message: 'unavailable' }).available).toBe(false);
    expect(classifyServiceHistoryError({ status: 403, message: 'missing scope vehicle_device_data' }).error)
      .toBe('MISSING_VEHICLE_DATA_SCOPE');
  });
});
