import { describe, expect, it } from 'vitest';
import { CLERK_BYPASS_ROUTES, isClerkBypassRoute } from './publicRoutes';

describe('public Clerk bypass routes', () => {
  it('lets marketing, legal, and Tesla-first screens skip Clerk initialization', () => {
    for (const route of ['landing', 'preview', 'how-it-works', 'about', 'privacy', 'terms', 'login', 'signup']) {
      expect(isClerkBypassRoute(route)).toBe(true);
    }
  });

  it('keeps signed-in app routes on Clerk so sessions can still resolve', () => {
    expect(isClerkBypassRoute('overview')).toBe(false);
    expect(isClerkBypassRoute('account')).toBe(false);
    expect(isClerkBypassRoute('add-vehicle')).toBe(false);
    expect(CLERK_BYPASS_ROUTES.has('overview')).toBe(false);
  });
});
