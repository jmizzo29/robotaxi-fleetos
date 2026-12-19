import { describe, expect, it } from 'vitest';
import { buildExceptionQueue } from './exceptionQueue';

const healthy = {
  id: 'tesla-1',
  isReal: true,
  name: 'OCE',
  status: 'PARKED',
  battery: 80,
  city: 'Orlando',
  revenue: 0,
};

describe('exception queue', () => {
  it('stays quiet when the car is parked, charged, and not overdue', () => {
    const queue = buildExceptionQueue({
      realFleet: [healthy],
      syncState: 'success',
      trusted: false,
      now: new Date('2026-12-18T14:00:00'),
    });
    expect(queue.items).toEqual([]);
    expect(queue.quietCount).toBe(1);
  });

  it('lists asleep and low battery as separate reasons with actions', () => {
    const queue = buildExceptionQueue({
      realFleet: [{ ...healthy, status: 'ASLEEP', battery: 22, vin: '5YJ' }],
      syncState: 'success',
      now: new Date('2026-12-18T14:00:00'),
    });
    const kinds = queue.items.map((item) => item.kind);
    expect(kinds).toContain('asleep');
    expect(kinds).toContain('battery');
    expect(queue.items.find((item) => item.kind === 'battery').detail).toMatch(/4:00 PM/);
    expect(queue.items.find((item) => item.kind === 'battery').detail).toMatch(/confirm/i);
  });

  it('flags cleaning only after the owner has a date or a trip count', () => {
    const quiet = buildExceptionQueue({ realFleet: [healthy], syncState: 'success' });
    expect(quiet.items.some((item) => item.kind === 'cleaning')).toBe(false);

    const due = buildExceptionQueue({
      realFleet: [healthy],
      syncState: 'success',
      opsByVehicle: {
        'tesla-1': { lastCleanedOn: '2026-12-01', cleanEveryDays: 3 },
      },
      now: new Date('2026-12-18T14:00:00'),
    });
    expect(due.items.some((item) => item.kind === 'cleaning')).toBe(true);
  });

  it('flags a parked car with GPS away from a hub as a stuck-car rescue', () => {
    const queue = buildExceptionQueue({
      realFleet: [{
        ...healthy,
        latitude: 28.5383,
        longitude: -81.3792,
      }],
      syncState: 'success',
      now: new Date('2026-12-18T14:00:00'),
    });
    const stuck = queue.items.find((item) => item.kind === 'stuck');
    expect(stuck).toBeTruthy();
    expect(stuck.action).toBe('rescue');
    expect(stuck.detail).toMatch(/live tesla/i);
    expect(stuck.detail).toMatch(/no wheel or pedals/i);
  });

  it('flags under-earning only when live gross is below modeled cost', () => {
    const queue = buildExceptionQueue({
      realFleet: [{ ...healthy, revenue: 4 }],
      totalEarnings: 4,
      syncState: 'success',
      trusted: true,
      now: new Date('2026-12-18T14:00:00'),
    });
    const earning = queue.items.find((item) => item.kind === 'earning');
    expect(earning).toBeTruthy();
    expect(earning.detail).toMatch(/live gross/i);
    expect(earning.detail).toMatch(/modeled/i);
  });
});
