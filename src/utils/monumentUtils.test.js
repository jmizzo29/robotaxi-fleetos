import { describe, expect, it } from 'vitest';
import { getFleetMembersByTile, getGrowSheetPayload, getMonumentTake } from './monumentUtils';

const fleet = [
  { id: 'CAR-001', status: 'REPOSITIONING', latitude: 28.5, longitude: -81.3 },
  { id: 'CAR-002', status: 'CHARGING', latitude: 28.4, longitude: -81.4 },
  { id: 'CAR-003', status: 'OFFLINE', latitude: 28.3, longitude: -81.5 },
  { id: 'CAR-004', status: 'IN SERVICE', maintenanceScore: 70 },
];

describe('getFleetMembersByTile', () => {
  it('returns active vehicles for the active tile', () => {
    const members = getFleetMembersByTile('active', fleet, [], 0, 'idle');
    expect(members).toHaveLength(1);
    expect(members[0].cab).toBe('CAB-001');
  });

  it('returns charging vehicles for the charge tile', () => {
    const members = getFleetMembersByTile('charging', fleet, [], 0, 'idle');
    expect(members).toHaveLength(1);
    expect(members[0].cab).toBe('CAB-002');
  });

  it('returns service vehicles for the down tile and asleep cars for the asleep tile', () => {
    const down = getFleetMembersByTile('down', fleet, [], 0, 'idle');
    expect(down).toHaveLength(1);
    expect(down[0].cab).toBe('CAB-004');

    const asleep = getFleetMembersByTile('asleep', fleet, [], 0, 'idle');
    expect(asleep).toHaveLength(1);
    expect(asleep[0].cab).toBe('CAB-003');
  });
});

describe('getMonumentTake', () => {
  it('does not show $830 / 20 trips · Orlando without trusted revenue', () => {
    const demo = [
      { id: 'CAR-001', isReal: false, revenue: 4822, utilization: 72, city: 'Orlando' },
    ];
    const real = [{ id: 'tesla-1', isReal: true, display_name: 'Model Y', revenue: 0 }];
    const take = getMonumentTake([...demo, ...real], real, 0, 'success');
    expect(take.amount).toBe('—');
    expect(take.projected).toBe(false);
    expect(take.subline).toBe('no trips yet');
    expect(take.subline).not.toMatch(/Orlando/);
    expect(take.subline).not.toMatch(/\d+\s+trips/);
  });

  it('shows verified trip counts only from trusted ledger revenue', () => {
    const real = [{ id: 'tesla-1', isReal: true, revenue: 120, tripsToday: 3, city: 'Tampa' }];
    const take = getMonumentTake(real, real, 120, 'success');
    expect(take.amount).toBe('$120');
    expect(take.subline).toBe('3 trips · Tampa');
    expect(take.projected).toBe(false);
  });
});

describe('getGrowSheetPayload', () => {
  it('does not invent a +$700/week personal forecast', () => {
    const payload = getGrowSheetPayload(fleet, 'Tampa');
    expect(payload.weeklyAmount).toBe('—');
    expect(payload.weeklyLabel).toMatch(/no personal weekly forecast/i);
    expect(payload.score).toBeNull();
    expect(payload.command).toBeNull();
    expect(payload.primaryLabel).toBe('Close preview');
    expect(payload.compareCity).toBe('Jacksonville');
  });

  it('compares Jacksonville back to Tampa', () => {
    const payload = getGrowSheetPayload(fleet, 'Jacksonville');
    expect(payload.city).toBe('Jacksonville');
    expect(payload.compareCity).toBe('Tampa');
    expect(payload.primaryLabel).toBe('Close preview');
    expect(payload.command).toBeNull();
  });
});
