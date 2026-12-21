/** Canonical public host for OwnerFleet. autofleeto.com stays allowed, not canonical. */
export const CANONICAL_APP_ORIGIN = 'https://roboagent-fleet.vercel.app';
export const TEAM_PREVIEW_APP_ORIGIN = 'https://roboagent-fleet-git-main-jmizzo29s-projects.vercel.app';

/**
 * Browser origin for production page loads. Tesla's registered callback stays
 * on CANONICAL_APP_ORIGIN — do not point TESLA_REDIRECT_URI here.
 */
export const PRODUCTION_BROWSER_ORIGIN = 'https://ownerfleet.com';
export const LEGACY_VERCEL_PRODUCTION_HOST = 'roboagent-fleet.vercel.app';

export const LEGACY_APP_ORIGINS = [
  'https://www.autofleeto.com',
  'https://autofleeto.com',
];

export const FUTURE_APP_ORIGINS = [
  'https://ownerfleet.com',
  'https://www.ownerfleet.com',
];

export const ALLOWED_APP_ORIGINS = [
  CANONICAL_APP_ORIGIN,
  TEAM_PREVIEW_APP_ORIGIN,
  ...LEGACY_APP_ORIGINS,
  ...FUTURE_APP_ORIGINS,
];

export function teslaCallbackUrl(origin = CANONICAL_APP_ORIGIN) {
  return `${String(origin).replace(/\/$/, '')}/api/tesla/callback`;
}

export const CANONICAL_TESLA_REDIRECT_URI = teslaCallbackUrl(CANONICAL_APP_ORIGIN);

function stripTrailingSlash(value) {
  return String(value || '').trim().replace(/\/$/, '');
}

function isLocalRedirect(value) {
  return /localhost|127\.0\.0\.1/i.test(String(value || ''));
}

/**
 * Tesla OAuth callback for Vercel / production login.
 * Never uses the request Host or clientOrigin — iPhone and desktop must
 * send Tesla the same registered URI.
 */
export function resolveTeslaRedirectUri({
  teslaRedirectUri = '',
  publicAppUrl = '',
} = {}) {
  const configured = stripTrailingSlash(teslaRedirectUri);
  if (configured && !isLocalRedirect(configured)) {
    return configured;
  }
  return teslaCallbackUrl(stripTrailingSlash(publicAppUrl) || CANONICAL_APP_ORIGIN);
}

export function isKnownAppHost(origin = '') {
  const value = String(origin).toLowerCase();
  return value.includes('roboagent-fleet.vercel.app')
    || value.includes('autofleeto.com')
    || value.includes('ownerfleet.com');
}

export function hostnameOf(value = '') {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return new URL(withProtocol).hostname.toLowerCase();
  } catch {
    return raw.split('/')[0].split(':')[0].toLowerCase();
  }
}

/** Exact production alias only. Preview hosts and staging.ownerfleet.com do not match. */
export function isLegacyVercelProductionHost(value = '') {
  return hostnameOf(value) === LEGACY_VERCEL_PRODUCTION_HOST;
}

/**
 * Tesla OAuth and the partner public key must keep working on the Vercel alias.
 * Page navigations are the only requests that move to ownerfleet.com.
 */
export function isLegacyVercelExemptPath(pathname = '/') {
  const path = String(pathname || '/');
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return normalized === '/api'
    || normalized.startsWith('/api/')
    || normalized === '/.well-known'
    || normalized.startsWith('/.well-known/');
}

/**
 * Absolute URL to send a browser to, or null when this request must stay put.
 * Preserves pathname, query string, and hash.
 */
export function legacyVercelPageRedirectUrl(input = '') {
  let url;
  try {
    url = input instanceof URL ? new URL(input.href) : new URL(String(input));
  } catch {
    return null;
  }
  if (!isLegacyVercelProductionHost(url.hostname)) return null;
  if (isLegacyVercelExemptPath(url.pathname)) return null;
  return new URL(`${url.pathname}${url.search}${url.hash}`, PRODUCTION_BROWSER_ORIGIN).toString();
}

/**
 * After Tesla OAuth (or another post-auth hop), send production visitors who
 * would land on the Vercel alias to ownerfleet.com. Relative paths, staging,
 * preview URLs, localhost, and ownerfleet.com itself are unchanged.
 */
export function resolvePostAuthReturnUrl(returnTo = '') {
  const value = String(returnTo || '').trim();
  if (!value || !/^https?:\/\//i.test(value)) return value;
  return legacyVercelPageRedirectUrl(value) || value;
}
