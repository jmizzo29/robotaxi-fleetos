import { useMemo, useState } from 'react';
import { useFleetAuthStatus } from '../../auth/FleetAuthContext';
import useNetworkEvents from '../../hooks/useNetworkEvents';
import useOwnerOps from '../../hooks/useOwnerOps';
import CityAlertStrip from './CityAlertStrip';
import OwnerBriefPanel from './OwnerBriefPanel';
import AccountSheet from './AccountSheet';
import ExploreMarketSheet from './ExploreMarketSheet';
import MonumentActionFooter from './MonumentActionFooter';
import MonumentBottomChrome from './MonumentBottomChrome';
import NetworkMonumentPanel from './NetworkMonumentPanel';
import { monument, monumentType } from './monumentTokens';
import { clearLocalComplianceState } from '../../services/betaCompliance';
import { logoutFleetOsAccount } from '../../services/sessionService';
import { getAccountSheetPayload, getGrowSheetPayload, isTeslaConnected } from '../../utils/monumentUtils';
import {
  getNetworkConvoy,
  getNetworkFooterLine,
  getNetworkHero,
} from '../../utils/networkMonumentUtils';

function EventList({ convoy, onRetry }) {
  if (convoy.loading) {
    return (
      <p className={`px-6 pb-4 text-center ${monumentType.sheetBody}`} style={{ color: monument.inkMuted }} data-testid="network-loading">
        Loading public events…
      </p>
    );
  }

  if (convoy.error) {
    return (
      <div className="px-6 pb-4 text-center" data-testid="network-error">
        <p className={monumentType.sheetBody} style={{ color: monument.ink }}>
          {convoy.timedOut
            ? 'The public event feed took too long.'
            : 'Public events could not be loaded.'}
        </p>
        <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{convoy.error}</p>
        <button
          type="button"
          onClick={onRetry}
          className={`mt-4 ${monumentType.actionLink}`}
          style={{ color: monument.action }}
        >
          Try again
        </button>
      </div>
    );
  }

  if (!convoy.configured) {
    return (
      <div className="px-6 pb-4" data-testid="network-empty">
        <p className={monumentType.sheetBody} style={{ color: monument.ink }}>
          No public event feed is configured. This tab does not invent concerts, stadium lifts, or demand scores.
        </p>
        {convoy.setupNote && (
          <p className={`mt-2 ${monumentType.sheetBody}`} style={{ color: monument.inkMuted }}>
            {convoy.setupNote}
          </p>
        )}
      </div>
    );
  }

  if (convoy.empty) {
    return (
      <div className="px-6 pb-4" data-testid="network-empty">
        <p className={monumentType.sheetBody} style={{ color: monument.ink }}>
          No upcoming public events in tracked cities for this window.
        </p>
        <p className={`mt-2 ${monumentType.revealHint}`} style={{ color: monument.inkMuted }}>
          {[convoy.source, convoy.asOfLabel ? `as of ${convoy.asOfLabel}` : null].filter(Boolean).join(' · ')}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2" data-testid="network-events">
      <p className={`px-1 pb-2 ${monumentType.revealHint}`} style={{ color: monument.inkMuted }}>
        {convoy.disclaimer}
      </p>
      <ul>
        {convoy.eventList.map((event) => (
          <li
            key={event.id}
            className="border-b py-3"
            style={{ borderColor: monument.hairline }}
          >
            <p className={monumentType.label} style={{ color: monument.inkMuted }}>{event.city}</p>
            <p className={`mt-1 ${monumentType.sheetBody}`} style={{ color: monument.ink }}>{event.title}</p>
            <p className={`mt-1 ${monumentType.revealHint}`} style={{ color: monument.inkMuted }}>
              {[event.startLabel, event.venue, event.category].filter(Boolean).join(' · ')}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function MonumentNetwork({
  fleet = [],
  realFleet = [],
  realSyncStatus = null,
  onNavigate = () => {},
  onDisconnect = null,
  embedded = false,
}) {
  const { user } = useFleetAuthStatus();
  const live = useNetworkEvents();
  const { ops, chooseHomeCity } = useOwnerOps();
  const [accountOpen, setAccountOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [growCity, setGrowCity] = useState('Tampa');
  const [signingOut, setSigningOut] = useState(false);

  const teslaConnected = useMemo(
    () => isTeslaConnected(realFleet, realSyncStatus),
    [realFleet, realSyncStatus],
  );

  const convoy = useMemo(() => getNetworkConvoy(fleet, live), [fleet, live]);
  const hero = useMemo(() => getNetworkHero(convoy), [convoy]);
  const footerLine = useMemo(() => getNetworkFooterLine(convoy), [convoy]);
  const growPayload = useMemo(() => getGrowSheetPayload(fleet, growCity), [fleet, growCity]);

  const accountPayload = useMemo(
    () => getAccountSheetPayload({
      userName: user?.fullName || user?.firstName || 'OwnerFleet Owner',
      fleet,
      realFleet,
      realSyncStatus,
    }),
    [user, fleet, realFleet, realSyncStatus],
  );

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      clearLocalComplianceState();
      try { sessionStorage.clear(); } catch { /* ignore */ }
      await logoutFleetOsAccount().catch(() => {});
      if (window.Clerk?.loaded && typeof window.Clerk.signOut === 'function') {
        await window.Clerk.signOut();
      }
      setAccountOpen(false);
      onNavigate('landing');
      window.location.hash = '#/landing';
      window.location.reload();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col" style={{ backgroundColor: monument.canvas }} data-testid="monument-network">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-5 pb-4 pt-6">
          <OwnerBriefPanel compact />
        </div>

        <div className="px-6 pb-3 text-center">
          <p className={monumentType.label} style={{ color: monument.ink }} data-testid="monument-tab-header">{hero.label}</p>
          <p className={`relative mt-2 ${monumentType.monumentSm}`} style={{ color: monument.action }}>
            <span className="command-hero-bloom command-hero-glow" aria-hidden="true" />
            <span className="relative">{hero.amount}</span>
          </p>
          <p className={`mt-2 ${monumentType.subline}`} style={{ color: monument.inkMuted }}>{hero.subline}</p>
        </div>

        <div className="px-5 pb-3">
          <CityAlertStrip
            homeCity={ops.homeCity}
            onChangeCity={chooseHomeCity}
            compact
          />
        </div>

        <NetworkMonumentPanel convoy={convoy} />
        <EventList convoy={convoy} onRetry={live.reload} />
      </div>

      <MonumentActionFooter
        line={footerLine}
        doItLabel="Review watch markets"
        onDoIt={() => {
          setGrowCity('Tampa');
          setExploreOpen(true);
        }}
      />

      {!embedded && (
        <MonumentBottomChrome
          utilityActive="network"
          onNavigate={onNavigate}
          onLongPress={() => setAccountOpen(true)}
        />
      )}

      <ExploreMarketSheet
        open={exploreOpen}
        payload={growPayload}
        onClose={() => setExploreOpen(false)}
        onStagePlan={() => setExploreOpen(false)}
        onCompare={() => setGrowCity(growPayload.compareCity)}
        staging={false}
      />

      <AccountSheet
        open={accountOpen}
        payload={accountPayload}
        onClose={() => setAccountOpen(false)}
        onNavigate={onNavigate}
        onSignOut={handleSignOut}
        signingOut={signingOut}
        teslaConnected={teslaConnected}
        onDisconnectTesla={onDisconnect}
      />
    </div>
  );
}
