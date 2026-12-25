/**
 * Extract live Tesla vehicle_state health fields.
 * TPMS pressures from Tesla are in bar; convert to PSI. Never invent missing readings.
 */

export const BAR_TO_PSI = 14.5038;
export const DEFAULT_TIRE_PSI_MIN = 36;
export const TIRE_CORNERS = [
  { key: 'fl', label: 'Front left', pressure: 'tpms_pressure_fl', soft: 'tpms_soft_warning_fl', hard: 'tpms_hard_warning_fl' },
  { key: 'fr', label: 'Front right', pressure: 'tpms_pressure_fr', soft: 'tpms_soft_warning_fr', hard: 'tpms_hard_warning_fr' },
  { key: 'rl', label: 'Rear left', pressure: 'tpms_pressure_rl', soft: 'tpms_soft_warning_rl', hard: 'tpms_hard_warning_rl' },
  { key: 'rr', label: 'Rear right', pressure: 'tpms_pressure_rr', soft: 'tpms_soft_warning_rr', hard: 'tpms_hard_warning_rr' },
];

const SOFTWARE_READY_STATUSES = new Set(['available', 'scheduled']);

function finiteNumber(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function truthyFlag(value) {
  return value === true || value === 'true' || value === 1;
}

export function vehicleStateFrom(vehicle = {}) {
  return vehicle?.vehicle_state && typeof vehicle.vehicle_state === 'object'
    ? vehicle.vehicle_state
    : {};
}

export function barToPsi(bar) {
  const value = finiteNumber(bar);
  if (value == null || value <= 0) return null;
  // Tesla vehicle_data reports bar. Values already in a PSI range are left as-is.
  if (value > 10) return Math.round(value);
  return Math.round(value * BAR_TO_PSI);
}

export function extractOdometerMiles(vehicle = {}) {
  const state = vehicleStateFrom(vehicle);
  const miles = finiteNumber(vehicle?.odometer ?? vehicle?.odometerMiles ?? state.odometer);
  if (miles == null || miles < 0) return null;
  return Math.round(miles);
}

export function extractTirePressures(vehicle = {}) {
  const state = vehicleStateFrom(vehicle);
  const stored = vehicle?.tpms && typeof vehicle.tpms === 'object' ? vehicle.tpms : {};
  return TIRE_CORNERS.map((corner) => {
    const storedTire = stored[corner.key] && typeof stored[corner.key] === 'object' ? stored[corner.key] : {};
    const bar = finiteNumber(
      storedTire.bar
      ?? vehicle?.[corner.pressure]
      ?? state[corner.pressure],
    );
    const psi = finiteNumber(storedTire.psi) ?? barToPsi(bar);
    const softWarning = truthyFlag(storedTire.softWarning ?? vehicle?.[corner.soft] ?? state[corner.soft]);
    const hardWarning = truthyFlag(storedTire.hardWarning ?? vehicle?.[corner.hard] ?? state[corner.hard]);
    return {
      key: corner.key,
      label: corner.label,
      bar: bar != null && bar > 0 && bar <= 10 ? bar : null,
      psi,
      softWarning,
      hardWarning,
    };
  });
}

export function extractSoftwareUpdate(vehicle = {}) {
  const state = vehicleStateFrom(vehicle);
  const raw = vehicle?.softwareUpdate && typeof vehicle.softwareUpdate === 'object'
    ? vehicle.softwareUpdate
    : (vehicle?.software_update && typeof vehicle.software_update === 'object'
      ? vehicle.software_update
      : (state.software_update && typeof state.software_update === 'object' ? state.software_update : {}));

  const status = String(raw.status ?? vehicle?.softwareUpdateStatus ?? '').trim().toLowerCase();
  const version = String(raw.version ?? vehicle?.softwareUpdateVersion ?? '').trim() || null;
  const downloadPerc = finiteNumber(raw.download_perc ?? raw.downloadPerc);
  const installPerc = finiteNumber(raw.install_perc ?? raw.installPerc);

  if (!status && !version && downloadPerc == null && installPerc == null) return null;

  return {
    status: status || null,
    version,
    downloadPerc,
    installPerc,
  };
}

export function softwareUpdateIsReady(update) {
  if (!update) return false;
  return SOFTWARE_READY_STATUSES.has(String(update.status || '').toLowerCase());
}

export function extractVehicleHealth(vehicle = {}, previous = null) {
  const odometer = extractOdometerMiles(vehicle) ?? extractOdometerMiles(previous || {});
  const tires = extractTirePressures(vehicle);
  const hasTireReading = tires.some((tire) => tire.psi != null || tire.softWarning || tire.hardWarning);
  const previousTires = previous ? extractTirePressures(previous) : null;
  const softwareUpdate = extractSoftwareUpdate(vehicle) || extractSoftwareUpdate(previous || {});

  return {
    odometer,
    tpms: hasTireReading
      ? Object.fromEntries(tires.map((tire) => [tire.key, tire]))
      : (previousTires?.some((tire) => tire.psi != null || tire.softWarning || tire.hardWarning)
        ? Object.fromEntries(previousTires.map((tire) => [tire.key, tire]))
        : null),
    softwareUpdate,
  };
}

export function lowTireReadings(vehicle = {}, thresholdPsi = DEFAULT_TIRE_PSI_MIN) {
  const threshold = Number(thresholdPsi) > 0 ? Number(thresholdPsi) : DEFAULT_TIRE_PSI_MIN;
  return extractTirePressures(vehicle).filter((tire) => {
    if (tire.hardWarning || tire.softWarning) return true;
    return tire.psi != null && tire.psi < threshold;
  });
}

export function formatLowTireTitle(vehicleName, tires = []) {
  if (!tires.length) return null;
  if (tires.length === 1) {
    const tire = tires[0];
    const psi = tire.psi != null ? ` (${tire.psi} PSI)` : '';
    return `${tire.label} tire low${psi}`;
  }
  const names = tires.map((tire) => {
    const psi = tire.psi != null ? ` ${tire.psi} PSI` : '';
    return `${tire.label}${psi}`;
  });
  return `${vehicleName || 'Tesla'} tires low: ${names.join(', ')}`;
}
