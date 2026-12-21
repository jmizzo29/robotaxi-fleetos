import { describe, expect, it } from 'vitest';
import { getIntegrationDetail, getIntegrationsConvoy } from './integrationsMonumentUtils';

describe('integration statuses', () => {
  it('gives every tile an explicit label and does not count planned items as live', () => {
    const convoy = getIntegrationsConvoy(
      { state: 'success' },
      { provider: 'agent' },
      { signedIn: false },
    );
    expect(convoy.tesla).toBe('On');
    expect(convoy.ai).toBe('On');
    expect(['On', 'Off']).toContain(convoy.mapbox);
    expect(convoy.memory).toBe('Planned');
    expect(convoy.signals).toBe('Planned');
    expect(convoy.auth).toBe('Off');
    expect(convoy.connected).toBeLessThan(convoy.total);
    expect(getIntegrationDetail('memory', convoy).status).toBe('Planned');
    expect(getIntegrationDetail('auth', convoy).status).toBe('Off');
    expect(getIntegrationDetail('signals', convoy).status).toBe('Planned');
    expect(getIntegrationDetail('ai', convoy).title).toBe('Fleet analysis');
    expect(getIntegrationDetail('ai', convoy).body).not.toMatch(/\bAI\b/);
  });

  it('marks sign-in on when the session is live', () => {
    const convoy = getIntegrationsConvoy(null, null, { signedIn: true });
    expect(convoy.auth).toBe('On');
    expect(convoy.authLive).toBe(true);
  });

  it('says when sign-in is still being checked', () => {
    const convoy = getIntegrationsConvoy(null, null, { signedIn: false, authPending: true });
    expect(convoy.auth).toBe('Checking');
    expect(convoy.authLive).toBe(false);
  });
});
