import { vehicleBatteryPercent, vehicleStateLabel } from './vehicleDisplayUtils';
import { allReachPoints, isNearReachPoint } from './hubReach';
import { hasCoords } from './geoDistance';

const IDLE_STATES = new Set(['Parked', 'Online', 'Asleep', 'Offline']);

export function telemetrySourceLabel(vehicle, { mock = false, preview = false } = {}) {
  if (preview) return 'Preview · sample car';
  if (mock || vehicle?.isReal === false) return 'Simulated · demo car';
  if (vehicle?.telemetryCached || vehicle?.telemetrySource === 'cached') {
    return 'Last known Tesla state · cached';
  }
  return 'Live Tesla telemetry';
}

export function isIdleAwayFromCharger(vehicle, { hubs, spots } = {}) {
  if (!vehicle) return false;
  const state = vehicleStateLabel(vehicle);
  if (state === 'Charging') return false;
  if (!IDLE_STATES.has(state) && !/idle|stuck|stranded/i.test(String(vehicle.status || vehicle.state || ''))) {
    return false;
  }
  if (!hasCoords(vehicle)) {
    return state === 'Offline' || state === 'Asleep';
  }
  const points = allReachPoints({ hubs, spots });
  if (!points.length) return true;
  return !isNearReachPoint(vehicle, points);
}

export function stuckCarSummary(vehicle, { hubs, spots, mock = false, preview = false } = {}) {
  const state = vehicleStateLabel(vehicle);
  const battery = vehicleBatteryPercent(vehicle);
  const located = hasCoords(vehicle);
  const source = telemetrySourceLabel(vehicle, { mock, preview });
  let reason = `${vehicle?.name || vehicle?.display_name || 'This car'} is idle away from a hub or charger.`;
  if (!located && (state === 'Offline' || state === 'Asleep')) {
    reason = `${vehicle?.name || vehicle?.display_name || 'This car'} is ${state.toLowerCase()} and has no GPS fix.`;
  } else if (state === 'Offline' || state === 'Asleep') {
    reason = `${vehicle?.name || vehicle?.display_name || 'This car'} is ${state.toLowerCase()} away from a hub or charger.`;
  }
  return {
    stuck: isIdleAwayFromCharger(vehicle, { hubs, spots }),
    state,
    battery,
    located,
    source,
    reason,
  };
}
