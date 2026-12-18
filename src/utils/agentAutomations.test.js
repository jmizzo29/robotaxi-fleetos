import { describe, expect, it } from 'vitest';
import { evaluateAutomations } from './agentAutomations';
import { buildFleetEconomics } from './ownerEconomics';

const car = {
  id: 'tesla-1',
  isReal: true,
  name: 'OCE',
  status: 'PARKED',
  battery: 30,
};

describe('agent automations', () => {
  it('recommends an off-peak charge without claiming Tesla was contacted', () => {
    const review = evaluateAutomations({
      realFleet: [car],
      now: new Date('2026-12-18T13:00:00'),
    });
    const charge = review.logs.find((entry) => entry.ruleId === 'off-peak-charge');
    expect(charge.outcome).toBe('recommended');
    expect(charge.text).toMatch(/recommendation only/i);
    expect(charge.text).toMatch(/not contacted/i);
    expect(review.recommendations[0].action).toBe('charge');
  });

  it('says a live rule still waits for confirmation', () => {
    const review = evaluateAutomations({
      realFleet: [car],
      now: new Date('2026-12-18T13:00:00'),
      automations: [{ id: 'off-peak-charge', enabled: true, mode: 'live', batteryBelow: 50 }],
    });
    const charge = review.logs.find((entry) => entry.ruleId === 'off-peak-charge');
    expect(charge.mode).toBe('live');
    expect(charge.text).toMatch(/until you confirm/i);
  });

  it('does not invent weather', () => {
    const review = evaluateAutomations({
      realFleet: [car],
      automations: [{ id: 'weather-pause', enabled: true, mode: 'preview' }],
    });
    const weather = review.logs.find((entry) => entry.ruleId === 'weather-pause');
    expect(weather.text).toMatch(/no live weather/i);
    expect(weather.text).toMatch(/did not invent/i);
  });

  it('does not treat a modeled cost as a live margin drop', () => {
    const economics = buildFleetEconomics({
      realFleet: [{ ...car, status: 'ASLEEP', revenue: 0 }],
      syncState: 'success',
      trusted: false,
    });
    const review = evaluateAutomations({
      realFleet: [{ ...car, status: 'ASLEEP', revenue: 0 }],
      economics,
      now: new Date('2026-12-18T13:00:00'),
    });
    const margin = review.logs.find((entry) => entry.ruleId === 'margin-drop');
    expect(margin.outcome).toBe('checked');
    expect(margin.text).toMatch(/no live gross/i);
  });

  it('flags a live gross that does not cover modeled cost', () => {
    const vehicle = { ...car, status: 'PARKED', revenue: 4 };
    const economics = buildFleetEconomics({
      realFleet: [vehicle],
      totalEarnings: 4,
      syncState: 'success',
      trusted: true,
    });
    const review = evaluateAutomations({
      realFleet: [vehicle],
      economics,
      now: new Date('2026-12-18T13:00:00'),
    });
    const margin = review.logs.find((entry) => entry.ruleId === 'margin-drop');
    expect(margin.outcome).toBe('recommended');
    expect(margin.text).toMatch(/live Tesla revenue/i);
    expect(margin.text).toMatch(/assumptions/i);
  });
});
