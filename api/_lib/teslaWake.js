/** Tesla wake helpers. Keep serverless wake requests short; clients poll until online. */

export const TESLA_WAKE_TIMEOUT_MESSAGE = 'Tesla is still waking. OwnerFleet will keep checking until the car is online.';

export function isTransitionalTeslaStatus(status) {
  const code = Number(status);
  return code === 408 || code === 504;
}

export function vehicleWakeState(vehicle = {}) {
  return String(vehicle.state || vehicle.status || '').trim().toLowerCase();
}

export function isTeslaVehicleOnline(vehicle = {}) {
  const state = vehicleWakeState(vehicle);
  if (state === 'online') return true;
  const status = String(vehicle.status || '').trim().toUpperCase();
  return ['PARKED', 'DRIVING', 'CHARGING', 'ONLINE'].includes(status)
    && state !== 'asleep'
    && state !== 'offline';
}

export function teslaWakeAcceptedPayload(payload = {}) {
  const vehicle = payload?.response && typeof payload.response === 'object'
    ? payload.response
    : payload;
  const waking = !isTeslaVehicleOnline(vehicle);
  return {
    ...payload,
    waking,
    retryable: waking,
    ...(waking ? { message: payload.message || TESLA_WAKE_TIMEOUT_MESSAGE } : {}),
  };
}

export function teslaWakeTimeoutPayload(error = null) {
  return {
    response: {
      state: 'offline',
    },
    waking: true,
    retryable: true,
    message: TESLA_WAKE_TIMEOUT_MESSAGE,
    ...(error?.message ? { detail: error.message } : {}),
  };
}
