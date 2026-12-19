/**
 * Marketing and legal screens that must render without waiting on Clerk.
 * Account stays off this list so Clerk sign-in controls can still load there.
 */
export const CLERK_BYPASS_ROUTES = new Set([
  'landing',
  'landing-entry',
  'login',
  'signup',
  'signup-email',
  'onboarding',
  'preview',
  'about',
  'how-it-works',
  'privacy',
  'terms',
  'agent',
  'rescue',
]);

export function isClerkBypassRoute(route) {
  return CLERK_BYPASS_ROUTES.has(route);
}
