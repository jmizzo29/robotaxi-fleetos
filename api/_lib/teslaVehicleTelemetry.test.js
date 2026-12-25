import { describe, expect, it } from 'vitest';
import {
  cachedTelemetryTimestamp,
  enrichVehicleTelemetry,
  isCachedVehicleDataUnavailable,
  normalizeVehicle,
  sanitizeCachedVehicleData,
} from './teslaVehicleTelemetry.js';

const asleep = {
  id: 11,
  id_s: '11',
  vin: '5YJ3E1EA7NF000001',
  display_name: 'Cybercab',
  state: 'asleep',
};

describe('cached Tesla vehicle telemetry', () => {
  it('strips location and drive data from cached payloads', () => {
    const sanitized = sanitizeCachedVehicleData({
      charge_state: { battery_level: 64, charging_state: 'Stopped', timestamp: 1_767_000_000_000 },
      drive_state: { latitude: 1, longitude: 2, speed: 12 },
      location_data: { latitude: 1, longitude: 2 },
      vehicle_state: { odometer: 1200, locked: true },
    });
    expect(sanitized.drive_state).toBeUndefined();
    expect(sanitized.location_data).toBeUndefined();
    expect(sanitized.charge_state.battery_level).toBe(64);
  });

  it('marks cached asleep cars as last-known state and keeps previous GPS', () => {
    const vehicle = normalizeVehicle(asleep, {
      charge_state: { battery_level: 58, charging_state: 'Disconnected', timestamp: 1_767_000_000_000 },
      vehicle_state: { odometer: 8800, car_version: '2026.32.1', locked: true },
    }, {
      source: 'cached',
      previous: { latitude: 30.27, longitude: -97.74, gpsAsOf: 123 },
    });

    expect(vehicle.battery).toBe(58);
    expect(vehicle.chargingState).toBe('Disconnected');
    expect(vehicle.telemetryCached).toBe(true);
    expect(vehicle.telemetrySource).toBe('cached');
    expect(vehicle.latitude).toBe(30.27);
    expect(vehicle.cachedAt).toBe(cachedTelemetryTimestamp({
      charge_state: { timestamp: 1_767_000_000_000 },
    }));
    expect(vehicle.status).toBe('ASLEEP');
    expect(vehicle.odometer).toBe(8800);
  });

  it('rejects Null Island GPS and keeps previous last-known coordinates and odometer', () => {
    const vehicle = normalizeVehicle({
      ...asleep,
      state: 'online',
    }, {
      drive_state: { latitude: 0, longitude: 0 },
      location_data: { latitude: 0, longitude: 0 },
      vehicle_state: { locked: true },
    }, {
      source: 'live',
      previous: { latitude: 28.09, longitude: -81.72, odometer: 18420 },
    });

    expect(vehicle.latitude).toBe(28.09);
    expect(vehicle.longitude).toBe(-81.72);
    expect(vehicle.odometer).toBe(18420);
  });

  it('extracts live odometer, TPMS PSI, and software update from vehicle_data', () => {
    const vehicle = normalizeVehicle({
      id: 11,
      id_s: '11',
      vin: '5YJ3E1EA7NF000001',
      display_name: 'Cybercab',
      state: 'online',
    }, {
      vehicle_state: {
        odometer: 12050.4,
        car_version: '2026.32.1',
        tpms_pressure_rl: 2.3,
        tpms_soft_warning_rl: true,
        software_update: { status: 'available', version: '2026.44.1', download_perc: 10, install_perc: 0 },
      },
    }, { source: 'live' });

    expect(vehicle.odometer).toBe(12050);
    expect(vehicle.tpms.rl.psi).toBe(33);
    expect(vehicle.tpms.rl.softWarning).toBe(true);
    expect(vehicle.softwareUpdate).toMatchObject({
      status: 'available',
      version: '2026.44.1',
      downloadPerc: 10,
    });
  });

  it('treats 404/408/412 as cached-data fallbacks', () => {
    expect(isCachedVehicleDataUnavailable({ status: 404 })).toBe(true);
    expect(isCachedVehicleDataUnavailable({ status: 408 })).toBe(true);
    expect(isCachedVehicleDataUnavailable({ status: 412 })).toBe(true);
    expect(isCachedVehicleDataUnavailable({ status: 500 })).toBe(false);
  });

  it('reads vehicle_data_cached for sleeping cars and never calls live vehicle_data', async () => {
    const calls = [];
    const request = async (path) => {
      calls.push(path);
      return {
        response: {
          charge_state: { battery_level: 71, charging_state: 'Complete', timestamp: 1_767_111_000_000 },
          vehicle_state: { odometer: 400, locked: true },
        },
      };
    };

    const vehicle = await enrichVehicleTelemetry({
      vehicle: asleep,
      request,
      baseURL: 'https://fleet-api.example',
    });

    expect(calls).toEqual(['/api/1/vehicles/5YJ3E1EA7NF000001/vehicle_data_cached']);
    expect(vehicle.battery).toBe(71);
    expect(vehicle.telemetrySource).toBe('cached');
  });

  it('keeps the vehicle list when cached data is missing', async () => {
    const request = async () => {
      const error = new Error('not found');
      error.status = 404;
      throw error;
    };
    const vehicle = await enrichVehicleTelemetry({ vehicle: asleep, request });
    expect(vehicle.vin).toBe(asleep.vin);
    expect(vehicle.battery).toBeUndefined();
    expect(vehicle.telemetrySource).toBe('none');
  });
});
