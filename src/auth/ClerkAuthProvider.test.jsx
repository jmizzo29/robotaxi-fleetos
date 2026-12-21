import { render, screen, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_INIT_TIMEOUT_MS } from './authTimeouts';
import { useFleetAuthStatus } from './FleetAuthContext';

const clerkState = {
  isLoaded: false,
  isSignedIn: false,
  user: null,
};

vi.mock('./clerkConfig', () => ({
  clerkPublishableKey: 'pk_test_ownerfleet_timeout',
  isClerkConfigured: () => true,
  isUsableClerkPublishableKey: () => true,
}));

vi.mock('@clerk/react', () => ({
  ClerkProvider: ({ children }) => children,
  AuthenticateWithRedirectCallback: () => null,
  useAuth: () => ({
    getToken: async () => null,
    isLoaded: clerkState.isLoaded,
    isSignedIn: clerkState.isSignedIn,
  }),
  useUser: () => ({ user: clerkState.user, isLoaded: clerkState.isLoaded }),
}));

vi.mock('../App', () => ({
  SsoCallbackPage: () => null,
}));

import ClerkAuthProvider from './ClerkAuthProvider';

function AuthProbe() {
  const { isAuthReady, isSignedIn } = useFleetAuthStatus();
  return (
    <div>
      <span data-testid="auth-ready">{String(isAuthReady)}</span>
      <span data-testid="signed-in">{String(isSignedIn)}</span>
    </div>
  );
}

describe('ClerkAuthProvider auth loading', () => {
  const originalHash = window.location.hash;

  beforeEach(() => {
    clerkState.isLoaded = false;
    clerkState.isSignedIn = false;
    clerkState.user = null;
    vi.useFakeTimers();
  });

  afterEach(() => {
    window.location.hash = originalHash;
    vi.useRealTimers();
  });

  it('marks public marketing routes ready without waiting for Clerk', () => {
    window.location.hash = '#/preview';
    render(
      <ClerkAuthProvider>
        <AuthProbe />
      </ClerkAuthProvider>,
    );

    expect(screen.getByTestId('auth-ready')).toHaveTextContent('true');
    expect(screen.getByTestId('signed-in')).toHaveTextContent('false');
  });

  it('falls back to signed-out ready state if Clerk never finishes loading', async () => {
    window.location.hash = '#/overview';
    render(
      <ClerkAuthProvider>
        <AuthProbe />
      </ClerkAuthProvider>,
    );

    expect(screen.getByTestId('auth-ready')).toHaveTextContent('false');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AUTH_INIT_TIMEOUT_MS);
    });

    expect(screen.getByTestId('auth-ready')).toHaveTextContent('true');
    expect(screen.getByTestId('signed-in')).toHaveTextContent('false');
  });

  it('stops waiting when Clerk frontend API bootstrap fails', async () => {
    window.location.hash = '#/overview';
    const entriesSpy = vi.spyOn(window.performance, 'getEntriesByType').mockReturnValue([{
      name: 'https://clerk.autofleeto.com/v1/client?__clerk_api_version=2026-11-18',
      responseStatus: 400,
    }]);

    render(
      <ClerkAuthProvider>
        <AuthProbe />
      </ClerkAuthProvider>,
    );

    await act(async () => {});

    expect(screen.getByTestId('auth-ready')).toHaveTextContent('true');
    expect(screen.getByTestId('signed-in')).toHaveTextContent('false');
    entriesSpy.mockRestore();
  });

  it('keeps a signed-in Clerk session after Clerk loads', () => {
    clerkState.isLoaded = true;
    clerkState.isSignedIn = true;
    clerkState.user = { id: 'user_1' };
    window.location.hash = '#/overview';

    render(
      <ClerkAuthProvider>
        <AuthProbe />
      </ClerkAuthProvider>,
    );

    expect(screen.getByTestId('auth-ready')).toHaveTextContent('true');
    expect(screen.getByTestId('signed-in')).toHaveTextContent('true');
  });
});
