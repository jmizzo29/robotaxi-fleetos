import { describe, expect, it } from 'vitest';
import {
  CYBERCAB_AUTONOMY_MONTHLY,
  CYBERCAB_COMMERCIAL_USE_NOTE,
  CYBERCAB_PURCHASE_PRICE,
  PROMO_FARE,
  buildUnitEconomics,
  sanitizeUnitEconomics,
} from './unitEconomics';

describe('unit economics', () => {
  it('starts with published Cybercab price and subscription', () => {
    const model = sanitizeUnitEconomics();
    expect(model.purchasePrice).toBe(CYBERCAB_PURCHASE_PRICE);
    expect(model.autonomyMonthly).toBe(CYBERCAB_AUTONOMY_MONTHLY);
    expect(model.purchasePrice).toBe(29990);
    expect(model.autonomyMonthly).toBe(299);
    expect(CYBERCAB_COMMERCIAL_USE_NOTE).toMatch(/personal, non-commercial use/i);
    expect(CYBERCAB_COMMERCIAL_USE_NOTE).toMatch(/hypothetical until commercial owner use opens/i);
  });

  it('keeps every input editable and clamps fleet size to 1-5', () => {
    const model = sanitizeUnitEconomics({ vehicleCount: 9, purchasePrice: 25000, autonomyMonthly: 199 });
    expect(model.vehicleCount).toBe(5);
    expect(model.purchasePrice).toBe(25000);
    expect(model.autonomyMonthly).toBe(199);
  });

  it('uses the $5 promo fare and reports break-even rides and days', () => {
    const promo = buildUnitEconomics({ fareMode: 'promo', ridesPerDay: 20 });
    const normal = buildUnitEconomics({ fareMode: 'normal', ridesPerDay: 20 });
    expect(promo.fare).toBe(PROMO_FARE);
    expect(promo.dailyNet).toBeLessThan(normal.dailyNet);
    expect(promo.breakEvenRides).toBeGreaterThan(normal.breakEvenRides);
    expect(promo.sourceLabel).toMatch(/modeled/i);
    expect(normal.daysToBreakEven).toBeGreaterThan(0);
    expect(normal.monthsToBreakEven).toBeGreaterThan(0);
  });

  it('says the car does not break even when daily net is not positive', () => {
    const economics = buildUnitEconomics({ fareMode: 'promo', ridesPerDay: 1, promoFare: 5 });
    expect(economics.dailyNet).toBeLessThan(0);
    expect(economics.daysToBreakEven).toBeNull();
  });
});
