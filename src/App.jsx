import { Suspense, lazy } from 'react';
import useHashRoute from './hooks/useHashRoute';
import { isClerkBypassRoute } from './auth/publicRoutes';
import PublicApp from './PublicApp';
import BootScreen from './components/BootScreen';

const ClerkAuthProvider = lazy(() => import('./auth/ClerkAuthProvider'));
const FleetApp = lazy(() => import('./FleetApp'));
const SsoCallbackPage = lazy(() => import('./pages/SsoCallbackPage'));
const VibeGallery = import.meta.env.DEV
  ? lazy(() => import('./dev/VibeGallery'))
  : null;

function AuthenticatedApp() {
  return (
    <Suspense fallback={<BootScreen />}>
      <ClerkAuthProvider>
        <FleetApp />
      </ClerkAuthProvider>
    </Suspense>
  );
}

function SsoApp() {
  return (
    <Suspense fallback={<BootScreen label="Returning to app..." />}>
      <ClerkAuthProvider>
        <SsoCallbackPage />
      </ClerkAuthProvider>
    </Suspense>
  );
}

export default function App() {
  const [route] = useHashRoute();

  if (import.meta.env.DEV && VibeGallery && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('vibe')) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-black" />}>
        <VibeGallery />
      </Suspense>
    );
  }

  if (window.location.pathname === '/sso-callback' || route === 'sso-callback') {
    return <SsoApp />;
  }

  if (isClerkBypassRoute(route)) {
    return <PublicApp />;
  }

  return <AuthenticatedApp />;
}
