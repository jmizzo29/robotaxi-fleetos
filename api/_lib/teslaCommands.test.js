import { describe, expect, it } from 'vitest';
import {
  TESLA_VIRTUAL_KEY_REQUIRED_MESSAGE,
  isUnsignedVehicleCommandError,
  unsignedChargingCommandsEnabled,
} from './teslaCommands.js';

describe('unsigned Tesla charging commands', () => {
  it('stays blocked unless an explicit unsigned-command override is set', () => {
    expect(unsignedChargingCommandsEnabled()).toBe(false);
  });

  it('detects Tesla unsigned / vehicle-command protocol errors', () => {
    expect(isUnsignedVehicleCommandError({ message: 'vehicle command protocol required' })).toBe(true);
    expect(isUnsignedVehicleCommandError({ message: 'unsigned command rejected' })).toBe(true);
    expect(isUnsignedVehicleCommandError({ message: 'vehicle asleep' })).toBe(false);
  });

  it('explains virtual-key pairing in plain English', () => {
    expect(TESLA_VIRTUAL_KEY_REQUIRED_MESSAGE).toMatch(/virtual-key pairing/i);
    expect(TESLA_VIRTUAL_KEY_REQUIRED_MESSAGE).toMatch(/planned next/i);
  });
});
