/** Guard unsigned Tesla charging commands until virtual-key pairing exists. */

export const TESLA_VIRTUAL_KEY_REQUIRED = 'TESLA_VIRTUAL_KEY_REQUIRED';

export const TESLA_VIRTUAL_KEY_REQUIRED_MESSAGE = 'Direct charging commands need Tesla virtual-key pairing, which is planned next. OwnerFleet did not send this command. Charge state, billed sessions, and fleet net profit still work without it.';

export function unsignedChargingCommandsEnabled() {
  return String(process.env.TESLA_ALLOW_UNSIGNED_COMMANDS || '').trim() === '1';
}

export function isUnsignedVehicleCommandError(error) {
  const text = `${error?.message || ''} ${error?.code || ''} ${JSON.stringify(error?.body || {})}`.toLowerCase();
  return (
    text.includes('unsigned')
    || text.includes('vehicle command protocol')
    || text.includes('vehicle_command_protocol')
    || text.includes('signed_command')
    || text.includes('must be signed')
    || text.includes('command signing')
    || text.includes('tesla vehicle command')
  );
}
