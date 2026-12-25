import { describe, expect, it } from 'vitest';
import {
  barToPsi,
  extractOdometerMiles,
  extractSoftwareUpdate,
  extractTirePressures,
  extractVehicleHealth,
  lowTireReadings,
  softwareUpdateIsReady,
} from './teslaVehicleHealth';

const liveVehicle = {
  vin: '5YJ3E1EA7NF000001',
  vehicle_state: {
    odometer: 12050.6,
    tpms_pressure_fl: 2.9,
    tpms_pressure_fr: 2.8,
    tpms_pressure_rl: 2.3,
    tpms_pressure_rr: 2.85,
    tpms_soft_warning_rl: true,
    tpms_hard_warning_fl: false,
    software_update: {
      status: 'available',
      version: '2026.44.1',
      download_perc: 0,
      install_perc: 0,
    },
  },
};

describe('Tesla vehicle health extraction', () => {
  it('rounds live odometer miles and ignores missing readings', () => {
    expect(extractOdometerMiles(liveVehicle)).toBe(12051);
    expect(extractOdometerMiles({})).toBeNull();
  });

  it('converts Tesla TPMS bar readings to PSI and keeps warning flags', () => {
    expect(barToPsi(2.3)).toBe(33);
    const tires = extractTirePressures(liveVehicle);
    expect(tires.find((tire) => tire.key === 'rl')).toMatchObject({
      psi: 33,
      softWarning: true,
    });
    expect(lowTireReadings(liveVehicle, 36).map((tire) => tire.key)).toEqual(['rl']);
  });

  it('does not invent tire pressure when Tesla omitted TPMS fields', () => {
    expect(extractTirePressures({}).every((tire) => tire.psi == null)).toBe(true);
    expect(lowTireReadings({}, 36)).toEqual([]);
  });

  it('reads software update status only when Tesla reported it', () => {
    const update = extractSoftwareUpdate(liveVehicle);
    expect(update).toMatchObject({
      status: 'available',
      version: '2026.44.1',
      downloadPerc: 0,
      installPerc: 0,
    });
    expect(softwareUpdateIsReady(update)).toBe(true);
    expect(softwareUpdateIsReady(extractSoftwareUpdate({
      vehicle_state: { software_update: { status: '', version: '' } },
    }))).toBe(false);
  });

  it('flattens health fields for the vehicle parser', () => {
    const health = extractVehicleHealth(liveVehicle);
    expect(health.odometer).toBe(12051);
    expect(health.tpms.rl.psi).toBe(33);
    expect(health.softwareUpdate.status).toBe('available');
  });
});
