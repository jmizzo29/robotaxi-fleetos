import { useMemo, useState } from 'react';
import { useFleetAuthStatus } from '../../auth/FleetAuthContext';
import AccountSheet from './AccountSheet';
import CommandMapPreview from '../home/CommandMapPreview';
import MapDetailSheet from './MapDetailSheet';
import MonumentActionFooter from './MonumentActionFooter';
import MonumentBottomChrome from './MonumentBottomChrome';
import { monument, monumentType } from './monumentTokens';
import { clearLocalComplianceState } from '../../services/betaCompliance';
import { logoutFleetOsAccount } from '../../services/sessionService';
import { getAccountSheetPayload, isTeslaConnected } from '../../utils/monumentUtils';
import { getMapFooterLine, getMapMonumentHero } from '../../utils/mapMonumentUtils';
import { isMockPreviewEnabled } from '../../utils/mockPreview';

export default function MonumentMap({
  fleet = [],
  realFleet = [],
  realSyncStatus = null,
  isLoadingReal = false,
  onNavigate = () => {},
  onDisconnect = null,
  embedded = false,
  mock = isMockPreviewEnabled(),
}) {
  const { user } = useFleetAuthStatus();
  const [mapOpen, setMapOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const syncState = isLoadingReal ? 'loading' : (realSyncStatus?.state ?? 'idle');
  const teslaConnected = useMemo(
    () => isTeslaConnected(realFleet, realSyncStatus),
    [realFleet, realSyncStatus],
  );
  const totalEarnings = realFleet.reduce((sum, vehicle) => sum + (Number(vehicle.revenue) || 0), 0);

  const hero = useMemo(
    () => getMapMonumentHero(fleet, realFleet, totalEarnings, syncState, { mock }),
    [fleet, realFleet, totalEarnings, syncState, mock],
  );

  const footerLine = useMemo(
    () => getMapFooterLine(fleet, realFleet, totalEarnings, syncState, { mock }),
    [fleet, realFleet, totalEarnings, syncState, mock],
  );

  const accountPayload = useMemo(
    () => getAccountSheetPayload({
      userName: user?.fullName || user?.firstName || 'ROBOAGENT Owner',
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
    <div
      className="relative flex h-full min-h-0 flex-col"
      style={{ backgroundColor: monument.canvas }}
      data-testid="monument-map"
    >
      <div className="shrink-0 px-6 pb-3 pt-6 text-center">
        <p className={monumentType.label} style={{ color: monument.ink }}>{hero.label}</p>
        <button
          type="button"
          onClick={() => setMapOpen(true)}
          className={`relative mt-2 ${monumentType.monumentSm}`}
          style={{ color: monument.ink }}
        >
          <span className="command-hero-bloom command-hero-glow" aria-hidden="true" />
          <span className="relative" data-testid="map-gps-count">{hero.amount}</span>
        </button>
        <p className={`mt-2 ${monumentType.subline}`} style={{ color: monument.inkMuted }} data-testid="map-gps-subline">{hero.subline}</p>
      </div>

      <div className="relative min-h-0 flex-1 px-3 pb-2">
        <CommandMapPreview
          fleet={fleet}
          realFleet={realFleet}
          totalEarnings={totalEarnings}
          syncState={syncState}
          teslaConnected={teslaConnected}
          mock={mock}
          mapHeightClass="h-full"
          bare
          flush
          showChromeFooter={false}
        />
      </div>

      <div className="relative z-10 shrink-0" style={{ backgroundColor: monument.canvas }}>
        <MonumentActionFooter
          line={footerLine}
          doItLabel="Open map"
          onDoIt={() => setMapOpen(true)}
        />
      </div>

      {!embedded && (
        <MonumentBottomChrome
          utilityActive="map"
          onNavigate={onNavigate}
          onLongPress={() => setAccountOpen(true)}
        />
      )}

      <MapDetailSheet
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        fleet={fleet}
        realFleet={realFleet}
        totalEarnings={totalEarnings}
        syncState={syncState}
        teslaConnected={teslaConnected}
        mock={mock}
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
