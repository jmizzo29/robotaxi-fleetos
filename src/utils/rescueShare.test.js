import { describe, expect, it } from 'vitest';
import { buildRescueCard, decodeRescueHash, encodeRescueHash, rescueCardToText } from './rescueShare';

describe('rescue share', () => {
  it('builds a crew card with GPS and no Tesla login', () => {
    const card = buildRescueCard({
      vehicle: {
        name: 'Cab A',
        isReal: true,
        status: 'PARKED',
        battery: 41,
        latitude: 30.2672,
        longitude: -97.7431,
        city: 'Austin',
      },
    });
    const text = rescueCardToText(card);
    expect(text).toMatch(/no tesla login/i);
    expect(text).toMatch(/30\.26720/);
    expect(text).toMatch(/photo check/i);
    expect(card.mapUrl).toMatch(/maps\.google/);
    expect(JSON.stringify(card)).not.toMatch(/vin|token|password/i);
  });

  it('round-trips a shareable hash without secrets', () => {
    const card = buildRescueCard({
      vehicle: { name: 'Cab A', status: 'OFFLINE', battery: 18, latitude: 25.76, longitude: -80.19 },
      preview: true,
    });
    const decoded = decodeRescueHash(encodeRescueHash(card));
    expect(decoded.name).toBe('Cab A');
    expect(decoded.battery).toBe(18);
    expect(decoded.source).toMatch(/preview/i);
    expect(decoded.loginNote).toMatch(/no tesla login/i);
  });
});
