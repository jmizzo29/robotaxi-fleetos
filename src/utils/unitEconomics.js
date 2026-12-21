import { formatOwnerDollars } from './ownerEconomics';

export const CYBERCAB_PURCHASE_PRICE = 29990;
export const CYBERCAB_AUTONOMY_MONTHLY = 299;
export const PROMO_FARE = 5;
export const NORMAL_FARE = 12;
export const CYBERCAB_COMMERCIAL_USE_NOTE = 'Tesla’s first-buyer contract limits Cybercab to personal, non-commercial use. Robotaxi network, ride-hail, delivery, or rental use needs Tesla’s written permission, and the car only runs in Robotaxi zones. Modeled ride earnings stay hypothetical until commercial owner use opens.';

export const DEFAULT_UNIT_ECONOMICS = {
  vehicleCount: 1,
  purchasePrice: CYBERCAB_PURCHASE_PRICE,
  autonomyMonthly: CYBERCAB_AUTONOMY_MONTHLY,
  fareMode: 'normal',
  promoFare: PROMO_FARE,
  normalFare: NORMAL_FARE,
  ridesPerDay: 12,
  electricityDaily: 5.6,
  insuranceMonthly: 210,
  cleaningMonthly: 300,
  tiresMonthly: 80,
  financingMonthly: 0,
};

function clampNumber(value, fallback, { min = 0, max = 1000000 } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

export function sanitizeUnitEconomics(input = {}) {
  const fareMode = input.fareMode === 'promo' ? 'promo' : 'normal';
  return {
    vehicleCount: Math.round(clampNumber(input.vehicleCount, DEFAULT_UNIT_ECONOMICS.vehicleCount, { min: 1, max: 5 })),
    purchasePrice: clampNumber(input.purchasePrice, DEFAULT_UNIT_ECONOMICS.purchasePrice, { max: 200000 }),
    autonomyMonthly: clampNumber(input.autonomyMonthly, DEFAULT_UNIT_ECONOMICS.autonomyMonthly, { max: 2000 }),
    fareMode,
    promoFare: clampNumber(input.promoFare, DEFAULT_UNIT_ECONOMICS.promoFare, { max: 200 }),
    normalFare: clampNumber(input.normalFare, DEFAULT_UNIT_ECONOMICS.normalFare, { max: 200 }),
    ridesPerDay: clampNumber(input.ridesPerDay, DEFAULT_UNIT_ECONOMICS.ridesPerDay, { max: 80 }),
    electricityDaily: clampNumber(input.electricityDaily, DEFAULT_UNIT_ECONOMICS.electricityDaily, { max: 200 }),
    insuranceMonthly: clampNumber(input.insuranceMonthly, DEFAULT_UNIT_ECONOMICS.insuranceMonthly, { max: 5000 }),
    cleaningMonthly: clampNumber(input.cleaningMonthly, DEFAULT_UNIT_ECONOMICS.cleaningMonthly, { max: 5000 }),
    tiresMonthly: clampNumber(input.tiresMonthly, DEFAULT_UNIT_ECONOMICS.tiresMonthly, { max: 5000 }),
    financingMonthly: clampNumber(input.financingMonthly, DEFAULT_UNIT_ECONOMICS.financingMonthly, { max: 5000 }),
  };
}

export function fareForMode(model) {
  const clean = sanitizeUnitEconomics(model);
  return clean.fareMode === 'promo' ? clean.promoFare : clean.normalFare;
}

export function buildUnitEconomics(input = {}) {
  const model = sanitizeUnitEconomics(input);
  const fare = fareForMode(model);
  const dailyGross = fare * model.ridesPerDay;
  const dailyAutonomy = model.autonomyMonthly / 30;
  const dailyInsurance = model.insuranceMonthly / 30;
  const dailyCleaning = model.cleaningMonthly / 30;
  const dailyTires = model.tiresMonthly / 30;
  const dailyFinancing = model.financingMonthly / 30;
  const dailyCost = dailyAutonomy + dailyInsurance + dailyCleaning + dailyTires + dailyFinancing + model.electricityDaily;
  const dailyNet = dailyGross - dailyCost;
  const monthlyNet = dailyNet * 30;
  const breakEvenRides = fare > 0 ? dailyCost / fare : null;
  const fleetDailyNet = dailyNet * model.vehicleCount;
  const fleetMonthlyNet = monthlyNet * model.vehicleCount;
  const fleetPurchase = model.purchasePrice * model.vehicleCount;
  const daysToBreakEven = dailyNet > 0 ? fleetPurchase / fleetDailyNet : null;
  const monthsToBreakEven = daysToBreakEven == null ? null : daysToBreakEven / 30;

  return {
    model,
    fare,
    fareLabel: model.fareMode === 'promo' ? 'Promo fares' : 'Normal fares',
    dailyGross,
    dailyCost,
    dailyNet,
    monthlyNet,
    fleetDailyNet,
    fleetMonthlyNet,
    fleetPurchase,
    breakEvenRides,
    daysToBreakEven,
    monthsToBreakEven,
    sourceLabel: 'Modeled · editable assumptions, not live Tesla earnings',
    formula: `Daily net = (${formatOwnerDollars(fare)} fare × ${model.ridesPerDay} rides) − daily costs. Break-even rides = daily costs ÷ fare. Days to recover the car = purchase price ÷ daily net.`,
  };
}
