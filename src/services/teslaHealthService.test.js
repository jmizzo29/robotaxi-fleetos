import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTeslaLoginUrl, startTeslaOAuth } from './teslaHealthService';

describe('getTeslaLoginUrl', () => {
  it('points at the Tesla login API with a return hash', () => {
    const url = getTeslaLoginUrl('overview');
    expect(url).toContain('/tesla/login?');
    expect(url).toContain('returnTo=');
    expect(url).toContain('overview');
  });
});

describe('startTeslaOAuth', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('navigates to Tesla login instead of no-op', () => {
    const replace = vi.fn();
    vi.stubGlobal('window', {
      location: {
        origin: 'https://roboagent-fleet.vercel.app',
        pathname: '/',
        replace,
      },
      dispatchEvent: vi.fn(),
    });
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });

    const result = startTeslaOAuth('overview');
    expect(result.ok).toBe(true);
    expect(replace).toHaveBeenCalledTimes(1);
    const target = replace.mock.calls[0][0];
    expect(target).toContain('/tesla/login?');
    expect(target).toContain('returnTo=');
    expect(decodeURIComponent(target)).toContain('https://ownerfleet.com/#/overview');
    expect(decodeURIComponent(target)).not.toContain('https://roboagent-fleet.vercel.app/#/overview');
  });

  it('starts Tesla login from ownerfleet.com without bouncing to the Vercel alias', () => {
    const replace = vi.fn();
    vi.stubGlobal('window', {
      location: {
        origin: 'https://ownerfleet.com',
        pathname: '/',
        replace,
      },
      dispatchEvent: vi.fn(),
    });
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });

    const result = startTeslaOAuth('overview');
    expect(result.ok).toBe(true);
    const target = replace.mock.calls[0][0];
    expect(target).toContain('/tesla/login?');
    expect(decodeURIComponent(target)).toContain('https://ownerfleet.com/#/overview');
    expect(decodeURIComponent(target)).toContain('clientOrigin=https://ownerfleet.com');
  });

  it('keeps staging and preview return URLs on their own hosts', () => {
    const replace = vi.fn();
    vi.stubGlobal('window', {
      location: {
        origin: 'https://staging.ownerfleet.com',
        pathname: '/',
        replace,
      },
      dispatchEvent: vi.fn(),
    });
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });

    startTeslaOAuth('overview');
    expect(decodeURIComponent(replace.mock.calls[0][0])).toContain('https://staging.ownerfleet.com/#/overview');

    replace.mockClear();
    window.location.origin = 'https://roboagent-fleet-git-staging-jmizzo29s-projects.vercel.app';
    startTeslaOAuth('overview');
    expect(decodeURIComponent(replace.mock.calls[0][0]))
      .toContain('https://roboagent-fleet-git-staging-jmizzo29s-projects.vercel.app/#/overview');
  });

  it('returns a clear error instead of failing silently', () => {
    vi.stubGlobal('window', {
      location: { origin: 'https://example.com', pathname: '/', replace: undefined },
      dispatchEvent: vi.fn(),
    });
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });

    const result = startTeslaOAuth('overview');
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/not available/i);
  });
});
