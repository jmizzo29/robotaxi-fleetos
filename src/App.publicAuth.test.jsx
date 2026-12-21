import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_INIT_TIMEOUT_MS, SESSION_CHECK_TIMEOUT_MS } from './auth/authTimeouts';
import { FleetAuthContext } from './auth/FleetAuthContext';

const getFleetOsSession = vi.fn();

vi.mock('./auth/ClerkAuthProvider', () => ({
  default: ({ children }) => children,
}));

vi.mock('./hooks/useFleetSimulation', () => ({
  useFleetSimulation: () => ({
    fleet: [],
    timelineEvents: [],
    replayMode: false,
    setReplayMode: vi.fn(),
    commandQueue: [],
    enqueueCommand: vi.fn(),
    refreshRealTesla: vi.fn(),
    disconnectRealTesla: vi.fn(),
    isLoadingReal: false,
    realSyncStatus: 'idle',
  }),
}));

vi.mock('./hooks/useAiFleetAnalysis', () => ({
  default: () => ({ analysis: { recommendations: [] }, isAnalyzing: false }),
}));

vi.mock('./services/sessionService', async () => {
  const actual = await vi.importActual('./services/sessionService');
  return {
    ...actual,
    getFleetOsSession: (...args) => getFleetOsSession(...args),
  };
});

vi.mock('./components/home/CommandMapPreview', () => ({
  default: () => <div data-testid="preview-map">Preview map</div>,
}));

vi.mock('./components/monument/MonumentChainShell', () => ({
  default: () => <div data-testid="command-home">Command</div>,
}));

import App from './App';
import FleetApp from './FleetApp';

function renderApp(auth) {
  return render(
    <FleetAuthContext.Provider value={auth}>
      <App />
    </FleetAuthContext.Provider>,
  );
}

function renderFleetApp(auth) {
  return render(
    <FleetAuthContext.Provider value={auth}>
      <FleetApp />
    </FleetAuthContext.Provider>,
  );
}

describe('public routes while auth is loading', () => {
  const originalHash = window.location.hash;
  const loadingAuth = {
    isAuthReady: false,
    isSignedIn: false,
    authMode: 'clerk',
    user: null,
  };

  beforeEach(() => {
    getFleetOsSession.mockReset();
    getFleetOsSession.mockResolvedValue({ authenticated: false });
  });

  afterEach(() => {
    window.location.hash = originalHash;
  });

  it.each([
    ['#/landing', /preview before delivery/i],
    ['#/preview', /preview · sample data/i],
    ['#/how-it-works', /you approve everything/i],
    ['#/about', /about ownerfleet/i],
    ['#/privacy', /privacy policy/i],
    ['#/terms', /terms of service/i],
  ])('renders %s immediately without the session spinner', async (hash, content) => {
    window.location.hash = hash;
    renderApp(loadingAuth);

    expect(screen.queryByText(/checking your session/i)).not.toBeInTheDocument();
    expect(await screen.findByText(content)).toBeInTheDocument();
  });
});

describe('auth stall fallback', () => {
  const originalHash = window.location.hash;

  beforeEach(() => {
    getFleetOsSession.mockReset();
    vi.useFakeTimers();
  });

  afterEach(() => {
    window.location.hash = originalHash;
    vi.useRealTimers();
  });

  it('never leaves a protected route spinning if Clerk and session stay unresolved', async () => {
    window.location.hash = '#/overview';
    getFleetOsSession.mockImplementation(() => new Promise(() => {}));

    renderApp({
      isAuthReady: false,
      isSignedIn: false,
      authMode: 'clerk',
      user: null,
    });

    vi.useRealTimers();
    expect(await screen.findByText(/checking your session/i)).toBeInTheDocument();

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, AUTH_INIT_TIMEOUT_MS + SESSION_CHECK_TIMEOUT_MS + 50));
    });
    await act(async () => {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(window.location.hash).toBe('#/landing');
    expect(screen.queryByText(/checking your session/i)).not.toBeInTheDocument();
    expect(await screen.findByText(/preview before delivery/i)).toBeInTheDocument();
  }, 15000);

  it('opens Command when Clerk is signed in', async () => {
    window.location.hash = '#/overview';
    getFleetOsSession.mockResolvedValue({ authenticated: true, teslaConnected: true });

    renderFleetApp({
      isAuthReady: true,
      isSignedIn: true,
      authMode: 'clerk',
      user: { id: 'user_1' },
    });

    expect(screen.getByTestId('command-home')).toBeInTheDocument();
    expect(screen.queryByText(/checking your session/i)).not.toBeInTheDocument();
  });

  it('opens Command from a Tesla cookie session without waiting for Clerk', async () => {
    window.location.hash = '#/overview';
    getFleetOsSession.mockResolvedValue({ authenticated: true, teslaConnected: true });

    renderFleetApp({
      isAuthReady: false,
      isSignedIn: false,
      authMode: 'clerk',
      user: null,
    });

    await act(async () => {});

    expect(screen.getByTestId('command-home')).toBeInTheDocument();
    expect(screen.queryByText(/checking your session/i)).not.toBeInTheDocument();
  });
});
