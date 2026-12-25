import { describe, expect, it } from 'vitest';
import {
  billedAmountFromSession,
  dedupeImportedBills,
  extractChargingHistoryRows,
  formatImportedBillsStatus,
  missingChargingHistoryPayload,
  normalizeSuperchargerBill,
  normalizeSuperchargerBills,
  sortSuperchargerBillsNewestFirst,
} from './teslaSuperchargerBilling';

const teslaPayload = {
  response: {
    data: [
      {
        sessionId: 'sess-1',
        vin: '5YJ3E1EA7KF000001',
        chargeStartDateTime: '2026-12-04T03:00:00-05:00',
        siteLocationName: 'Supercharger Orlando',
        fees: [
          { feeType: 'CHARGING', totalDue: 12.4, currencyCode: 'USD', uom: 'kWh', usageBase: 41.2 },
          { feeType: 'PARKING', totalDue: 0, currencyCode: 'USD' },
        ],
      },
      {
        sessionId: 'sess-free',
        vin: '5YJ3E1EA7KF000001',
        chargeStartDateTime: '2026-12-05T03:00:00-05:00',
        siteLocationName: 'Supercharger Tampa',
        fees: [{ feeType: 'CHARGING', totalDue: 0, currencyCode: 'USD' }],
      },
      {
        sessionId: 'sess-1',
        vin: '5YJ3E1EA7KF000001',
        chargeStartDateTime: '2026-12-04T03:00:00-05:00',
        siteLocationName: 'Supercharger Orlando',
        fees: [{ totalDue: 12.4, currencyCode: 'USD' }],
      },
    ],
    hasMoreData: false,
  },
};

describe('Tesla Supercharger billing import', () => {
  it('reads Tesla response.data rows and prefers fee totalDue', () => {
    expect(extractChargingHistoryRows(teslaPayload)).toHaveLength(3);
    expect(billedAmountFromSession(teslaPayload.response.data[0]).amount).toBe(12.4);
  });

  it('normalizes billed sessions and skips zero-cost or duplicate rows', () => {
    const bills = normalizeSuperchargerBills(teslaPayload);
    expect(bills).toHaveLength(1);
    expect(bills[0]).toMatchObject({
      externalId: 'sess-1',
      date: '2026-12-04',
      amount: 12.4,
      category: 'Charging',
      location: 'Supercharger Orlando',
      kwh: 41.2,
      vin: '5YJ3E1EA7KF000001',
    });
    expect(normalizeSuperchargerBill(teslaPayload.response.data[1])).toBeNull();
  });

  it('never invents a dollar amount when Tesla omitted fees', () => {
    expect(normalizeSuperchargerBill({
      sessionId: 'no-fees',
      chargeStartDateTime: '2026-12-06T12:00:00Z',
      siteLocationName: 'Unknown site',
    })).toBeNull();
  });

  it('deduplicates imported bills by externalId so a second tap cannot double-count', () => {
    const incoming = normalizeSuperchargerBills(teslaPayload);
    const first = dedupeImportedBills([], incoming);
    expect(first).toHaveLength(1);
    const second = dedupeImportedBills(
      [{ id: 'sc-sess-1', externalId: 'sess-1', amount: 12.4 }],
      incoming,
    );
    expect(second).toHaveLength(0);
  });

  it('formats a one-line import status and an honest missing-scope payload', () => {
    expect(formatImportedBillsStatus({ importedCount: 3, importedTotal: 42.18 }))
      .toBe('Imported 3 Supercharger bills ($42.18)');
    expect(formatImportedBillsStatus({ importedCount: 0, importedTotal: 0 }))
      .toBe('No new Supercharger bills found');
    expect(missingChargingHistoryPayload()).toMatchObject({
      ok: false,
      needsReconnect: true,
    });
    expect(missingChargingHistoryPayload().reason).toMatch(/vehicle_charging_cmds/);
  });

  it('sorts normalized Supercharger bills newest-first', () => {
    const bills = sortSuperchargerBillsNewestFirst([
      { externalId: 'older', date: '2026-12-01', startedAt: '2026-12-01T18:00:00Z', amount: 9.5 },
      { externalId: 'newer', date: '2026-12-20', startedAt: '2026-12-20T18:00:00Z', amount: 14.1 },
    ]);
    expect(bills.map((bill) => bill.externalId)).toEqual(['newer', 'older']);
  });
});
