import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_INIT_TIMEOUT_MS, SESSION_CHECK_TIMEOUT_MS } from './auth/authTimeouts';
import { FleetAuthContext } from './auth/FleetAuthContext';

const getFleetOsSession = vi.fn();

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

vi.mock('./components/monument', async () => {
  const actual = await vi.importActual('./components/monument');
  return {
    ...actual,
    MonumentChainShell: () => <div data-testid="command-home">Command</div>,
  };
});

import App from './App';

function renderApp(auth) {
  return render(
    <FleetAuthContext.Provider value={auth}>
      <App />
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
  ])('renders %s immediately without the session spinner', (hash, content) => {
    window.location.hash = hash;
    renderApp(loadingAuth);

    expect(screen.queryByText(/checking your session/i)).not.toBeInTheDocument();
    expect(screen.getByText(content)).toBeInTheDocument();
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

    expect(screen.getByText(/checking your session/i)).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AUTH_INIT_TIMEOUT_MS);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_CHECK_TIMEOUT_MS);
    });
    await act(async () => {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(window.location.hash).toBe('#/landing');
    expect(screen.queryByText(/checking your session/i)).not.toBeInTheDocument();
    expect(screen.getByText(/preview before delivery/i)).toBeInTheDocument();
  });

  it('opens Command when Clerk is signed in', () => {
    window.location.hash = '#/overview';
    getFleetOsSession.mockResolvedValue({ authenticated: true, teslaConnected: true });

    renderApp({
      isAuthReady: true,
      isSignedIn: true,
      authMode: 'clerk',
      user: { id: 'user_1' },
    });

    expect(screen.queryByText(/checking your session/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('command-home')).toBeInTheDocument();
  });
});
