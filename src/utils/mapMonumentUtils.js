import { vehicleStateLabel } from './vehicleDisplayUtils';
import {
  getMapLocatedVehicles,
  getMapTruthSource,
  isVehicleMoving,
} from './mapTruthUtils';

function gpsCounts(source, located) {
  const asleep = located.filter((vehicle) => {
    const state = vehicleStateLabel(vehicle);
    return state === 'Asleep' || state === 'Offline';
  }).length;
  return {
    total: source.length,
    fixes: located.length,
    asleep,
  };
}

export function getMapMonumentHero(fleet, realFleet, totalEarnings, syncState, { mock = false, townLabel = null } = {}) {
  void totalEarnings;
  const source = getMapTruthSource(fleet, realFleet, { mock });
  const located = getMapLocatedVehicles(source);
  const { total, fixes, asleep } = gpsCounts(source, located);
  const city = located.find((vehicle) => vehicle.city)?.city
    || source.find((vehicle) => vehicle.city)?.city;
  const cityLabel = townLabel || (city ? String(city).trim() : null);

  let subline = 'no vehicles yet';
  if (mock) {
    subline = cityLabel ? `demo preview · ${cityLabel}` : 'demo preview — not live telemetry';
  } else if (syncState === 'loading' && total === 0) {
    subline = 'syncing Tesla';
  } else if (total > 0 && fixes === 0) {
    subline = cityLabel
      ? `Tesla linked · no live GPS · ${cityLabel}`
      : 'Tesla linked · no GPS yet';
  } else if (located.some((vehicle) => vehicle.gpsLastKnown) && asleep === fixes) {
    subline = cityLabel
      ? `last-known · ${cityLabel} · asleep`
      : `${fixes} of ${total} last-known · asleep`;
  } else if (located.some((vehicle) => vehicle.gpsLastKnown)) {
    subline = cityLabel
      ? `last-known · ${cityLabel}`
      : `${fixes} of ${total} last-known GPS`;
  } else if (fixes > 0 && asleep === fixes) {
    subline = `${fixes} of ${total} with GPS · asleep`;
  } else if (fixes > 0) {
    subline = cityLabel
      ? `${fixes} of ${total} with GPS · ${cityLabel}`
      : `${fixes} of ${total} with live GPS`;
  }

  return {
    label: 'MAP',
    amount: `${fixes}/${total}`,
    subline,
    active: Math.max(0, fixes - asleep),
    total,
    located: fixes,
    mock,
  };
}

export function getMapFooterLine(fleet, realFleet, totalEarnings, syncState, { mock = false } = {}) {
  void totalEarnings;
  const source = getMapTruthSource(fleet, realFleet, { mock });
  const located = getMapLocatedVehicles(source);
  const { total, fixes, asleep } = gpsCounts(source, located);

  if (mock) {
    return 'Demo preview — simulated pins and demand overlays.';
  }
  if (syncState === 'loading' && total === 0) {
    return 'Syncing Tesla location…';
  }
  if (!source.length) {
    return 'Connect Tesla to show live fleet positions.';
  }
  if (!located.length) {
    return 'Tesla is linked, but no vehicle has reported GPS yet.';
  }

  const count = `${fixes} of ${total} with live GPS`;
  const moving = located.find(isVehicleMoving);
  const focus = moving || located[0];
  const name = focus.display_name || focus.name || 'Tesla';
  const city = focus.city ? String(focus.city).split(',')[0].trim() : null;
  const asleepNote = asleep === fixes ? ' The car is asleep, so this is a reported position, not an active trip.' : '';

  if (moving && city) return `${name} is moving near ${city}. ${count}.${asleepNote}`;
  if (moving) return `${name} is moving. ${count}.${asleepNote}`;
  if (city && asleep === fixes) return `${name} is asleep in ${city}. ${count}.`;
  if (city) return `${name} is in ${city}. ${count}.`;
  if (asleep === fixes) return `${count}.${asleepNote}`;
  return `${count}.`;
}
