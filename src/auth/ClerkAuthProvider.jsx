import { ClerkProvider, useAuth, useUser, AuthenticateWithRedirectCallback } from '@clerk/react';
import { useEffect, useState } from 'react';
import useHashRoute from '../hooks/useHashRoute';
import { setAuthTokenProvider } from '../services/authTokenStore';
import { AUTH_INIT_TIMEOUT_MS } from './authTimeouts';
import { clerkPublishableKey, isClerkConfigured } from './clerkConfig';
import { FleetAuthContext } from './FleetAuthContext';
import { isClerkBypassRoute } from './publicRoutes';
import SsoCallbackPage from '../pages/SsoCallbackPage';
import { watchClerkFrontendFailure } from './clerkLoad';

function ClerkSessionBridge({ children }) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const [loadTimedOut, setLoadTimedOut] = useState(false);

  useEffect(() => {
    if (isLoaded) return undefined;

    const timer = window.setTimeout(() => setLoadTimedOut(true), AUTH_INIT_TIMEOUT_MS);
    const stopWatching = watchClerkFrontendFailure(() => setLoadTimedOut(true));
    return () => {
      window.clearTimeout(timer);
      stopWatching();
    };
  }, [isLoaded]);

  useEffect(() => {
    if (!isSignedIn) {
      setAuthTokenProvider(null);
      return undefined;
    }

    setAuthTokenProvider(() => getToken());
    return () => setAuthTokenProvider(null);
  }, [getToken, isSignedIn]);

  const clerkReady = Boolean(isLoaded);
  return (
    <FleetAuthContext.Provider value={{
      isAuthReady: clerkReady || loadTimedOut,
      isSignedIn: clerkReady && Boolean(isSignedIn),
      authMode: 'clerk',
      user: clerkReady ? user : null,
    }}
    >
      {children}
    </FleetAuthContext.Provider>
  );
}

export default function ClerkAuthProvider({ children }) {
  const [route] = useHashRoute();
  const isSsoCallback = typeof window !== 'undefined' && window.location.pathname === '/sso-callback';

  // Public marketing, legal, and Tesla-first routes bypass Clerk UI. Add-vehicle
  // stays inside ClerkProvider so a signed-in owner cannot mint a guest OAuth session.
  const isPublicAuthRoute = isClerkBypassRoute(route);

  if (isPublicAuthRoute) {
    // Render custom dark auth pages completely outside ClerkProvider.
    // This guarantees the "Continue with Tesla Account" / "Connect Tesla Account" buttons
    // do a direct backend redirect to Tesla OAuth with no Clerk UI interference.
    // It also keeps iOS Safari ITP from stalling these pages on Clerk's cross-domain load.
    return (
      <FleetAuthContext.Provider value={{ isAuthReady: true, isSignedIn: false, authMode: 'native', user: null }}>
        {children}
      </FleetAuthContext.Provider>
    );
  }

  if (!isClerkConfigured()) {
    if (isSsoCallback) {
      return <SsoCallbackPage />;
    }
    return (
      <FleetAuthContext.Provider value={{ isAuthReady: true, isSignedIn: false, authMode: 'native', user: null }}>
        {children}
      </FleetAuthContext.Provider>
    );
  }

  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      signInFallbackRedirectUrl="/#/onboarding"
      signUpFallbackRedirectUrl="/#/onboarding"
      afterSignOutUrl="/"
      appearance={{
        layout: {
          socialButtonsPlacement: 'bottom',
          socialButtonsVariant: 'blockButton',
          logoPlacement: 'none',
        },
        variables: {
          colorPrimary: '#5ED4C8',
          colorBackground: '#08090B',
          colorText: '#ffffff',
          colorTextSecondary: '#C6C8CE',
          colorInputBackground: '#18181b',
          colorInputText: '#ffffff',
          colorNeutral: '#3f3f46',
          borderRadius: '1rem',
          fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        },
        elements: {
          card: 'border border-white/10 bg-[#08090B] text-white shadow-xl shadow-black/50',
          modalBackdrop: 'bg-black/60 backdrop-blur-sm',
          headerTitle: 'text-white font-semibold tracking-tight',
          headerSubtitle: 'text-white/70',
          formFieldLabel: 'text-white/60 font-medium',
          formFieldInput: 'border-white/20 bg-zinc-900 text-white placeholder:text-white/40 focus:border-emerald-500 focus:ring-0',
          formButtonPrimary: 'bg-white text-black hover:bg-white/90 shadow-none font-semibold',
          socialButtonsBlockButton: 'border border-white/20 bg-white text-black hover:bg-white/90',
          socialButtonsBlockButtonText: 'text-black font-medium',
          socialButtonsBlockButton__github: 'hidden',
          socialButtonsBlockButton__apple: 'hidden',
          dividerLine: 'bg-white/10',
          dividerText: 'text-white/50',
          footer: 'bg-[#08090B] border-white/10',
          footerAction: 'text-white/50',
          footerActionLink: 'text-emerald-400 hover:text-emerald-300',
          identityPreviewText: 'text-white/60',
          formResendCodeLink: 'text-emerald-400 hover:text-emerald-300',
          otpCodeFieldInput: 'border-white/20 bg-zinc-900 text-white',
          navbarButton: 'text-white/50 hover:text-white',
          userButtonPopoverCard: 'border border-white/10 bg-[#08090B] text-white',
          userButtonPopoverActionButton: 'text-white/80 hover:bg-white/5',
          userButtonPopoverActionButtonText: 'text-white',
          userButtonPopoverFooter: 'hidden',
        },
      }}
    >
      {isSsoCallback ? (
        <>
          <AuthenticateWithRedirectCallback />
          <SsoCallbackPage />
        </>
      ) : (
        <ClerkSessionBridge>{children}</ClerkSessionBridge>
      )}
    </ClerkProvider>
  );
}
