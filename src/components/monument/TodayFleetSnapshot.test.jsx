import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recordVehicleCleaned } from '../../services/ownerExceptionRulesStore';
import CommandDesk from './CommandDesk';

vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));

const connectedCar = {
  vin: '5YJ3E1EA7NF000001',
  name: 'Night Shift',
  display_name: 'Night Shift',
  isReal: true,
  battery: 64,
  chargingState: 'Disconnected',
  status: 'PARKED',
  state: 'online',
  city: 'Austin',
  odometer: 8420,
  batteryRange: 171,
  syncedAt: new Date().toISOString(),
};

const sleepingCar = {
  ...connectedCar,
  name: 'Sleepy Cab',
  display_name: 'Sleepy Cab',
  battery: 58,
  chargingState: 'Stopped',
  status: 'ASLEEP',
  state: 'asleep',
  telemetryCached: true,
  telemetrySource: 'cached',
  city: undefined,
  latitude: undefined,
  longitude: undefined,
};

function renderToday(props = {}) {
  return render(
    <CommandDesk
      realFleet={[]}
      totalEarnings={0}
      syncState="idle"
      teslaConnectNeeded
      teslaAccountConnected={false}
      footer={{ line: 'Connect Tesla to load your car.', doItLabel: 'Connect Tesla' }}
      onDoIt={vi.fn()}
      {...props}
    />,
  );
}

describe('Today fleet snapshot rendering', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('puts a connected car snapshot above City Status with live fields', () => {
    recordVehicleCleaned('local', connectedCar.vin, {
      odometer: connectedCar.odometer,
      cleanedAt: new Date().toISOString(),
    });

    renderToday({
      realFleet: [connectedCar],
      teslaConnectNeeded: false,
      teslaAccountConnected: true,
      syncState: 'success',
    });

    const framing = screen.getByTestId('today-framing');
    const snapshot = screen.getByTestId('your-fleet-today');
    const city = screen.getByTestId('city-alert-strip');
    expect(framing).toHaveTextContent('Your car, city status, and Owner Brief.');
    expect(framing.compareDocumentPosition(snapshot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(snapshot.compareDocumentPosition(city) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('Your Fleet Today')).toBeInTheDocument();
    expect(screen.getByTestId('today-vehicle-name')).toHaveTextContent('Night Shift');
    expect(screen.getByTestId('today-battery')).toHaveTextContent('64%');
    expect(screen.getByText('Unplugged')).toBeInTheDocument();
    expect(screen.getByTestId('today-vehicle-state')).toHaveTextContent('Parked');
    expect(screen.getByTestId('your-fleet-today')).toHaveTextContent('Austin');
    expect(screen.getByText('8,420 mi')).toBeInTheDocument();
    expect(screen.getByText('171 mi')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sync now' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View telemetry' })).toBeInTheDocument();
    expect(screen.getByTestId('today-all-clear')).toHaveTextContent('All clear — 0 exceptions');

    const brief = screen.getByTestId('latest-owner-brief');
    expect(city.compareDocumentPosition(brief) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(brief).toHaveTextContent('Latest Owner Brief');
    expect(screen.getByText(/las vegas robotaxi depot approved at 3338 fremont st with 48 charging spaces/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /see all in network/i })).toBeInTheDocument();
  });

  it('keeps Latest Owner Brief below the car and City Status, and opens Network from See all', () => {
    const onSeeAllOwnerBrief = vi.fn();
    renderToday({ onSeeAllOwnerBrief });

    const fleetFirst = screen.getByTestId('today-car-first');
    const city = screen.getByTestId('city-alert-strip');
    const brief = screen.getByTestId('latest-owner-brief');
    expect(fleetFirst.compareDocumentPosition(city) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(city.compareDocumentPosition(brief) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByTestId('latest-owner-brief-item-las-vegas-robotaxi-depot-2026-12-31')).toHaveTextContent(/dec 31, 2026 · las vegas/i);
    expect(screen.getByText(/tesla ends 2026 with 3,081 robotaxis registered in texas/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /see all in network/i }));
    expect(onSeeAllOwnerBrief).toHaveBeenCalledTimes(1);
  });

  it('labels a sleeping car as cached and never invents missing location', () => {
    recordVehicleCleaned('local', sleepingCar.vin, {
      odometer: sleepingCar.odometer,
      cleanedAt: new Date().toISOString(),
    });

    renderToday({
      realFleet: [sleepingCar],
      teslaConnectNeeded: false,
      teslaAccountConnected: true,
      syncState: 'success',
    });

    expect(screen.getByTestId('today-vehicle-state')).toHaveTextContent('Asleep · cached');
    expect(screen.getByTestId('today-honesty-note')).toHaveTextContent(/not woken/i);
    expect(screen.getByText('Location').parentElement).toHaveTextContent('Waiting for GPS');
    expect(screen.getByTestId('your-fleet-today')).not.toHaveTextContent(/0\.000,\s*0\.000/);
    expect(screen.getByTestId('your-fleet-today')).not.toHaveTextContent(/live tesla/i);
  });

  it('shows cached town and odometer for an asleep car instead of Null Island or a dash', () => {
    window.localStorage.setItem('ownerfleet_vehicle_gps_v1', JSON.stringify({
      [sleepingCar.vin]: {
        latitude: 28.0947,
        longitude: -81.7234,
        town: 'Lake Alfred',
        state: 'FL',
        odometer: 18420,
      },
    }));

    renderToday({
      realFleet: [{ ...sleepingCar, latitude: 0, longitude: 0, odometer: undefined }],
      teslaConnectNeeded: false,
      teslaAccountConnected: true,
      syncState: 'success',
    });

    expect(screen.getByText('Location').parentElement).toHaveTextContent('Lake Alfred, FL');
    expect(screen.getByText('Odometer').parentElement).toHaveTextContent('18,420 mi');
    expect(screen.getByTestId('your-fleet-today')).not.toHaveTextContent(/0\.000,\s*0\.000/);
  });

  it('shows wake progress on Today Sync now and exception alert buttons', () => {
    const onSync = vi.fn();
    renderToday({
      realFleet: [{
        ...sleepingCar,
        tpms: {
          fl: { psi: 37, softWarning: true },
          fr: { psi: 37, softWarning: true },
          rl: { psi: 37, softWarning: true },
        },
      }],
      teslaConnectNeeded: false,
      teslaAccountConnected: true,
      syncState: 'success',
      onSync,
      syncProgress: 'Waking Tesla…',
    });

    expect(screen.getByTestId('today-sync-now')).toHaveTextContent('Waking Tesla…');
    expect(screen.getByTestId('today-alert-sync-now')).toHaveTextContent('Waking Tesla…');
    fireEvent.click(screen.getByTestId('today-sync-now'));
    expect(onSync).not.toHaveBeenCalled();
  });

  it('shows a plain-English wake error on the Today card', () => {
    renderToday({
      realFleet: [sleepingCar],
      teslaConnectNeeded: false,
      teslaAccountConnected: true,
      syncState: 'success',
      syncError: 'Tesla did not come online in time. Keep the car in coverage, wait a few seconds, then tap Sync now again.',
    });

    expect(screen.getByTestId('today-sync-error')).toHaveTextContent(/did not come online in time/i);
  });

  it('shows an honest Connect Tesla prompt when Tesla is not linked', () => {
    renderToday();

    expect(screen.getByTestId('today-connect-tesla')).toBeInTheDocument();
    expect(screen.getByTestId('today-connect-tesla')).toHaveTextContent('Connect Tesla');
    expect(screen.queryByTestId('your-fleet-today')).toBeNull();
    expect(screen.queryByTestId('today-battery')).toBeNull();
    expect(screen.getByTestId('today-alerts-need-tesla')).toBeInTheDocument();
    expect(screen.getByTestId('city-alert-strip')).toBeInTheDocument();
    expect(screen.getByTestId('latest-owner-brief')).toBeInTheDocument();
  });

  it('opens alert rules and persists a new low-battery threshold', () => {
    recordVehicleCleaned('local', connectedCar.vin, {
      odometer: connectedCar.odometer,
      cleanedAt: new Date().toISOString(),
    });

    renderToday({
      realFleet: [{ ...connectedCar, battery: 18 }],
      teslaConnectNeeded: false,
      teslaAccountConnected: true,
      syncState: 'success',
    });

    expect(screen.getByTestId('today-alert-battery')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Alert rules' }));
    expect(screen.getAllByTestId('alert-rules-sheet').length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Under 15%' })[0]);
    expect(window.localStorage.getItem('ownerfleet_exception_rules_v1:local')).toMatch(/"batteryLowPercent":15/);
  });
});
