export const TESLA_NOT_CONNECTED_CODE = 'TESLA_NOT_CONNECTED';
export const TESLA_NOT_CONNECTED_MESSAGE = 'Connect Tesla for this OwnerFleet user before syncing telemetry.';

export function isTeslaNotConnectedError(error) {
  if (!error) return false;
  if (error.code === TESLA_NOT_CONNECTED_CODE) return true;
  return /connect tesla for this ownerfleet user before syncing telemetry/i.test(String(error.message || ''));
}

export function teslaSyncFailurePayload(error) {
  if (isTeslaNotConnectedError(error)) {
    return {
      status: 401,
      body: {
        error: TESLA_NOT_CONNECTED_CODE,
        message: error.message || TESLA_NOT_CONNECTED_MESSAGE,
      },
    };
  }

  const status = Number(error?.status);
  const safeStatus = status >= 400 && status < 600 ? status : 502;
  return {
    status: safeStatus,
    body: {
      error: error?.code && error.code !== TESLA_NOT_CONNECTED_CODE
        ? error.code
        : 'TESLA_API_UNAVAILABLE',
      message: error?.message || 'Tesla telemetry sync failed.',
    },
  };
}
