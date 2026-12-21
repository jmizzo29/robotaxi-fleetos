import { describe, expect, it } from 'vitest';
import { isClerkFrontendApiFailure } from './clerkLoad';

describe('Clerk frontend API failure detection', () => {
  it('flags origin or network failures on Clerk client bootstrap', () => {
    expect(isClerkFrontendApiFailure({
      name: 'https://clerk.autofleeto.com/v1/client?__clerk_api_version=2026-11-18',
      responseStatus: 400,
    })).toBe(true);
    expect(isClerkFrontendApiFailure({
      name: 'https://clerk.autofleeto.com/v1/environment?_clerk_js_version=6.50.6',
      responseStatus: 400,
    })).toBe(true);
  });

  it('ignores successful Clerk calls and unrelated assets', () => {
    expect(isClerkFrontendApiFailure({
      name: 'https://clerk.autofleeto.com/v1/client?__clerk_api_version=2026-11-18',
      responseStatus: 200,
    })).toBe(false);
    expect(isClerkFrontendApiFailure({
      name: 'https://ownerfleet.com/assets/index.js',
      responseStatus: 400,
    })).toBe(false);
  });
});
