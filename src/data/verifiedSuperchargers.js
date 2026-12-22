import sites from './verifiedSuperchargers.json' with { type: 'json' };

/** Open Superchargers from supercharge.info, snapshotted for offline fallback. */
export const VERIFIED_SUPERCHARGERS = Array.isArray(sites) ? sites : [];
