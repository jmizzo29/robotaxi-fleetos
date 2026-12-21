import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  ALLOWED_APP_ORIGINS,
  CANONICAL_APP_ORIGIN,
  CANONICAL_TESLA_REDIRECT_URI,
  LEGACY_APP_ORIGINS,
  LEGACY_VERCEL_PRODUCTION_HOST,
  PRODUCTION_BROWSER_ORIGIN,
  isKnownAppHost,
  isLegacyVercelExemptPath,
  isLegacyVercelProductionHost,
  legacyVercelPageRedirectUrl,
  resolvePostAuthReturnUrl,
  resolveTeslaRedirectUri,
  teslaCallbackUrl,
} from './publicAppOrigins';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('publicAppOrigins', () => {
  it('treats the Vercel production host as canonical', () => {
    expect(CANONICAL_APP_ORIGIN).toBe('https://roboagent-fleet.vercel.app');
    expect(teslaCallbackUrl()).toBe('https://roboagent-fleet.vercel.app/api/tesla/callback');
  });

  it('keeps autofleeto.com as a temporary extra origin, not the product URL', () => {
    expect(LEGACY_APP_ORIGINS).toEqual([
      'https://www.autofleeto.com',
      'https://autofleeto.com',
    ]);
    expect(ALLOWED_APP_ORIGINS).toContain(CANONICAL_APP_ORIGIN);
    expect(ALLOWED_APP_ORIGINS).toEqual(expect.arrayContaining(LEGACY_APP_ORIGINS));
    expect(ALLOWED_APP_ORIGINS).toContain('https://ownerfleet.com');
  });

  it('recognizes both the new host and leftover autofleeto bookmarks', () => {
    expect(isKnownAppHost('https://roboagent-fleet.vercel.app/#/landing')).toBe(true);
    expect(isKnownAppHost('https://www.autofleeto.com')).toBe(true);
    expect(isKnownAppHost('https://ownerfleet.com')).toBe(true);
    expect(isKnownAppHost('http://localhost:5173')).toBe(false);
  });

  it('always resolves Tesla OAuth to one registered callback, ignoring request host', () => {
    expect(CANONICAL_TESLA_REDIRECT_URI).toBe('https://roboagent-fleet.vercel.app/api/tesla/callback');
    expect(resolveTeslaRedirectUri()).toBe(CANONICAL_TESLA_REDIRECT_URI);
    expect(resolveTeslaRedirectUri({
      teslaRedirectUri: 'https://roboagent-fleet.vercel.app/api/tesla/callback/',
    })).toBe(CANONICAL_TESLA_REDIRECT_URI);
    expect(resolveTeslaRedirectUri({
      teslaRedirectUri: 'http://localhost:3001/callback',
      publicAppUrl: 'https://roboagent-fleet.vercel.app',
    })).toBe(CANONICAL_TESLA_REDIRECT_URI);
    expect(resolveTeslaRedirectUri({
      publicAppUrl: 'https://roboagent-fleet.vercel.app/',
    })).toBe(CANONICAL_TESLA_REDIRECT_URI);
  });
});

describe('legacy Vercel host page redirect', () => {
  it('keeps the Tesla callback on the Vercel alias and sends browsers to ownerfleet.com', () => {
    expect(PRODUCTION_BROWSER_ORIGIN).toBe('https://ownerfleet.com');
    expect(LEGACY_VERCEL_PRODUCTION_HOST).toBe('roboagent-fleet.vercel.app');
    expect(teslaCallbackUrl()).toBe('https://roboagent-fleet.vercel.app/api/tesla/callback');
    expect(isLegacyVercelExemptPath('/api/tesla/callback')).toBe(true);
    expect(isLegacyVercelExemptPath('/api')).toBe(true);
    expect(isLegacyVercelExemptPath('/.well-known/appspecific/com.tesla.3p.public-key.pem')).toBe(true);
    expect(isLegacyVercelExemptPath('/overview')).toBe(false);
  });

  it('recognizes only the exact production alias, not previews or staging', () => {
    expect(isLegacyVercelProductionHost('https://roboagent-fleet.vercel.app')).toBe(true);
    expect(isLegacyVercelProductionHost('roboagent-fleet.vercel.app:443')).toBe(true);
    expect(isLegacyVercelProductionHost('https://ROBOAGENT-FLEET.vercel.app/#/overview')).toBe(true);
    expect(isLegacyVercelProductionHost('https://staging.ownerfleet.com')).toBe(false);
    expect(isLegacyVercelProductionHost('https://ownerfleet.com')).toBe(false);
    expect(isLegacyVercelProductionHost('https://www.ownerfleet.com')).toBe(false);
    expect(isLegacyVercelProductionHost('https://roboagent-fleet-git-main-jmizzo29s-projects.vercel.app')).toBe(false);
    expect(isLegacyVercelProductionHost('https://roboagent-fleet-git-staging-jmizzo29s-projects.vercel.app/#/overview')).toBe(false);
    expect(isLegacyVercelProductionHost('http://localhost:5173')).toBe(false);
  });

  it('preserves path, query, and hash when moving a production page to ownerfleet.com', () => {
    expect(legacyVercelPageRedirectUrl('https://roboagent-fleet.vercel.app/#/overview'))
      .toBe('https://ownerfleet.com/#/overview');
    expect(legacyVercelPageRedirectUrl('https://roboagent-fleet.vercel.app/foo?x=1&y=2#/network'))
      .toBe('https://ownerfleet.com/foo?x=1&y=2#/network');
    expect(legacyVercelPageRedirectUrl('https://roboagent-fleet.vercel.app/?mock=1#/overview'))
      .toBe('https://ownerfleet.com/?mock=1#/overview');
  });

  it('does not redirect API, well-known, staging, preview, or ownerfleet.com itself', () => {
    expect(legacyVercelPageRedirectUrl('https://roboagent-fleet.vercel.app/api/tesla/callback?code=1&state=abc')).toBeNull();
    expect(legacyVercelPageRedirectUrl('https://roboagent-fleet.vercel.app/api/cron/owner-alerts')).toBeNull();
    expect(legacyVercelPageRedirectUrl('https://roboagent-fleet.vercel.app/.well-known/appspecific/com.tesla.3p.public-key.pem')).toBeNull();
    expect(legacyVercelPageRedirectUrl('https://staging.ownerfleet.com/#/overview')).toBeNull();
    expect(legacyVercelPageRedirectUrl('https://roboagent-fleet-git-staging-jmizzo29s-projects.vercel.app/#/overview')).toBeNull();
    expect(legacyVercelPageRedirectUrl('https://ownerfleet.com/#/overview')).toBeNull();
    expect(legacyVercelPageRedirectUrl('https://www.ownerfleet.com/account?tab=1')).toBeNull();
  });

  it('rewrites post-auth returns that landed on the Vercel alias and leaves every other return alone', () => {
    expect(resolvePostAuthReturnUrl('https://roboagent-fleet.vercel.app/#/overview'))
      .toBe('https://ownerfleet.com/#/overview');
    expect(resolvePostAuthReturnUrl('https://roboagent-fleet.vercel.app/api/tesla/callback'))
      .toBe('https://roboagent-fleet.vercel.app/api/tesla/callback');
    expect(resolvePostAuthReturnUrl('https://staging.ownerfleet.com/#/overview'))
      .toBe('https://staging.ownerfleet.com/#/overview');
    expect(resolvePostAuthReturnUrl('https://roboagent-fleet-git-main-jmizzo29s-projects.vercel.app/#/tesla'))
      .toBe('https://roboagent-fleet-git-main-jmizzo29s-projects.vercel.app/#/tesla');
    expect(resolvePostAuthReturnUrl('https://ownerfleet.com/#/account'))
      .toBe('https://ownerfleet.com/#/account');
    expect(resolvePostAuthReturnUrl('http://localhost:5173/#/overview'))
      .toBe('http://localhost:5173/#/overview');
    expect(resolvePostAuthReturnUrl('/#/tesla')).toBe('/#/tesla');
    expect(resolvePostAuthReturnUrl('')).toBe('');
  });

  it('publishes a host-scoped 307 that skips /api and /.well-known', () => {
    const config = JSON.parse(readFileSync(resolve(ROOT, 'vercel.json'), 'utf8'));
    expect(config.redirects).toEqual([
      {
        source: '/:path((?!api(?:/|$)|\\.well-known(?:/|$)).*)',
        has: [{ type: 'host', value: '^roboagent-fleet\\.vercel\\.app$' }],
        destination: 'https://ownerfleet.com/:path*',
        permanent: false,
      },
    ]);

    const host = /^roboagent-fleet\.vercel\.app$/;
    expect(config.redirects[0].has[0].value).toBe(host.source);
    expect(host.test('roboagent-fleet.vercel.app')).toBe(true);
    expect(host.test('staging.ownerfleet.com')).toBe(false);
    expect(host.test('ownerfleet.com')).toBe(false);
    expect(host.test('roboagent-fleet-git-staging-jmizzo29s-projects.vercel.app')).toBe(false);
    expect(host.test('www.ownerfleet.com')).toBe(false);

    const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
    expect(html).toContain("location.hostname !== 'roboagent-fleet.vercel.app'");
    expect(html).toContain("path.indexOf('/api/') === 0");
    expect(html).toContain("path.indexOf('/.well-known/') === 0");
    expect(html).toContain("location.replace('https://ownerfleet.com'");
  });
});
