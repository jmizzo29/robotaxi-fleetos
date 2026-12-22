import { Suspense, lazy, useMemo, useState } from 'react';
import { useFleetAuthStatus } from '../../auth/FleetAuthContext';
import useOwnerOps from '../../hooks/useOwnerOps';
import { MARKET_CITIES, cityById, hubsForCity } from '../../data/robotaxiMarkets';
import { getMapTruthSource, getMapLocatedVehicles } from '../../utils/mapTruthUtils';
import AccountSheet from './AccountSheet';
import HubReachPanel from './HubReachPanel';
import MapDetailSheet from './MapDetailSheet';

const CommandMapPreview = lazy(() => import('../home/CommandMapPreview'));
import MonumentActionFooter from './MonumentActionFooter';
import MonumentBottomChrome from './MonumentBottomChrome';
import { monument, monumentType } from './monumentTokens';
import { clearLocalComplianceState } from '../../services/betaCompliance';
import { logoutFleetOsAccount } from '../../services/sessionService';
import { startTeslaOAuth } from '../../services/teslaHealthService';
import { getAccountSheetPayload, isTeslaConnected } from '../../utils/monumentUtils';
import { getMapFooterLine, getMapMonumentHero } from '../../utils/mapMonumentUtils';
import { isMockPreviewEnabled } from '../../utils/mockPreview';
import { TESLA_CONNECT_COPY, needsTeslaConnect } from '../../utils/teslaConnectState';

export default function MonumentMap({
  fleet = [],
  realFleet = [],
  realSyncStatus = null,
  isLoadingReal = false,
  onNavigate = () => {},
  onDisconnect = null,
  embedded = false,
  mock = isMockPreviewEnabled(),
  preview = false,
  teslaAccountConnected = null,
}) {
  const { user } = useFleetAuthStatus();
  const { ops, update } = useOwnerOps();
  const [mapOpen, setMapOpen] = useState(false);
  const [hubsOpen, setHubsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const syncState = isLoadingReal ? 'loading' : (realSyncStatus?.state ?? 'idle');
  const teslaConnected = useMemo(
    () => teslaAccountConnected === true || isTeslaConnected(realFleet, realSyncStatus),
    [teslaAccountConnected, realFleet, realSyncStatus],
  );
  const teslaConnectNeeded = needsTeslaConnect({
    realFleet,
    realSyncStatus,
    teslaAccountConnected,
  });
  const totalEarnings = realFleet.reduce((sum, vehicle) => sum + (Number(vehicle.revenue) || 0), 0);
  const hubs = useMemo(
    () => hubsForCity(ops.homeCity, { allCities: ops.homeCity === 'all' }),
    [ops.homeCity],
  );
  const locatedVehicles = useMemo(
    () => getMapLocatedVehicles(getMapTruthSource(fleet, realFleet, { mock, preview })),
    [fleet, realFleet, mock, preview],
  );
  const fallbackView = useMemo(() => {
    const city = cityById(ops.homeCity === 'all' ? 'austin' : ops.homeCity);
    return { latitude: city.latitude, longitude: city.longitude, zoom: 10 };
  }, [ops.homeCity]);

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
        <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-white/50">Loading map…</div>}>
          <CommandMapPreview
            fleet={fleet}
            realFleet={realFleet}
            totalEarnings={totalEarnings}
            syncState={syncState}
            teslaConnected={teslaConnected}
            mock={mock}
            preview={preview}
            hubs={hubs}
            spots={ops.spots}
            fallbackView={fallbackView}
            mapHeightClass="h-full"
            bare
            flush
            showChromeFooter={false}
          />
        </Suspense>
      </div>

      <div className="relative z-10 shrink-0" style={{ backgroundColor: monument.canvas }}>
        <div className="flex items-center justify-between gap-3 px-5 pb-1">
          <button
            type="button"
            onClick={() => setHubsOpen((open) => !open)}
            className={monumentType.actionLink}
            style={{ color: monument.action }}
          >
            {hubsOpen ? 'Hide hubs' : 'Hubs and spots'}
          </button>
          <label className="flex items-center gap-2">
            <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>City</span>
            <select
              value={ops.homeCity}
              onChange={(event) => update({ homeCity: event.target.value })}
              className={`bg-transparent ${monumentType.monoSm}`}
              style={{ color: monument.ink }}
              aria-label="Map home city"
            >
              <option value="all">All cities</option>
              {MARKET_CITIES.map((city) => (
                <option key={city.id} value={city.id}>{city.name}</option>
              ))}
            </select>
          </label>
        </div>
        {hubsOpen && (
          <div className="max-h-56 overflow-y-auto px-5 pb-3">
            <HubReachPanel
              vehicles={locatedVehicles}
              homeCity={ops.homeCity}
              spots={ops.spots}
              preview={preview}
              onAddSpot={(spot) => update({ spots: [...ops.spots, spot] })}
              onRemoveSpot={(id) => update({ spots: ops.spots.filter((spot) => spot.id !== id) })}
            />
          </div>
        )}
        <MonumentActionFooter
          line={teslaConnectNeeded ? TESLA_CONNECT_COPY : footerLine}
          doItLabel={teslaConnectNeeded ? 'Connect Tesla' : 'Open map'}
          onDoIt={() => {
            if (teslaConnectNeeded) {
              startTeslaOAuth('overview');
              return;
            }
            setMapOpen(true);
          }}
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
        preview={preview}
        hubs={hubs}
        spots={ops.spots}
        fallbackView={fallbackView}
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
