import { Suspense, lazy, useMemo, useState } from 'react';
import { useFleetAuthStatus } from '../../auth/FleetAuthContext';
import useLocalMapContext from '../../hooks/useLocalMapContext';
import useOwnerOps from '../../hooks/useOwnerOps';
import { cityById, hubsForCity } from '../../data/robotaxiMarkets';
import MapLocationSelect from './MapLocationSelect';
import NearbyLocalCard from './NearbyLocalCard';
import { getMapTruthSource, getMapLocatedVehicles } from '../../utils/mapTruthUtils';
import AccountSheet from './AccountSheet';
import HubReachPanel from './HubReachPanel';
import MapDetailSheet from './MapDetailSheet';

const CommandMapPreview = lazy(() => import('../home/CommandMapPreview'));
import MonumentBottomChrome from './MonumentBottomChrome';
import { monument, monumentType } from './monumentTokens';
import { clearLocalComplianceState } from '../../services/betaCompliance';
import { logoutFleetOsAccount } from '../../services/sessionService';
import { startTeslaOAuth } from '../../services/teslaHealthService';
import { getAccountSheetPayload, isTeslaConnected } from '../../utils/monumentUtils';
import { getMapMonumentHero } from '../../utils/mapMonumentUtils';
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
  const { ops, update, chooseHomeCity } = useOwnerOps();
  const [mapOpen, setMapOpen] = useState(false);
  const [hubsOpen, setHubsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [mapFocus, setMapFocus] = useState('local');
  const [focusPoint, setFocusPoint] = useState(null);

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
  const locatedVehicles = useMemo(
    () => getMapLocatedVehicles(getMapTruthSource(fleet, realFleet, { mock, preview })),
    [fleet, realFleet, mock, preview],
  );
  const localMap = useLocalMapContext({
    vehicles: locatedVehicles,
    enabled: !mock,
  });
  const viewingLocal = mapFocus === 'local' && locatedVehicles.length > 0;
  const marketCityId = viewingLocal
    ? (localMap.nearestMarket?.id || (ops.homeCity === 'all' ? 'austin' : ops.homeCity))
    : (mapFocus === 'local' ? (ops.homeCity === 'all' ? 'austin' : ops.homeCity) : mapFocus);
  const hubs = useMemo(
    () => hubsForCity(marketCityId, { allCities: mapFocus === 'all' }),
    [marketCityId, mapFocus],
  );
  const fallbackView = useMemo(() => {
    if (viewingLocal && localMap.origin) {
      return { latitude: localMap.origin.latitude, longitude: localMap.origin.longitude, zoom: 10.2 };
    }
    const city = cityById(marketCityId);
    return { latitude: city.latitude, longitude: city.longitude, zoom: 10 };
  }, [viewingLocal, localMap.origin, marketCityId]);

  const townLabel = localMap.townLabel
    || locatedVehicles.find((vehicle) => vehicle.city)?.city
    || null;

  const hero = useMemo(
    () => getMapMonumentHero(fleet, realFleet, totalEarnings, syncState, { mock, townLabel }),
    [fleet, realFleet, totalEarnings, syncState, mock, townLabel],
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

  const handleFocusChange = (next) => {
    setFocusPoint(null);
    setMapFocus(next);
    if (next !== 'local') chooseHomeCity(next);
  };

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

  const visibleChargers = viewingLocal || locatedVehicles.length > 0 ? localMap.chargers : [];
  const mapHubs = viewingLocal ? [] : hubs;

  return (
    <div
      className="relative flex h-full min-h-0 min-w-0 flex-col overflow-x-hidden"
      style={{ backgroundColor: monument.canvas }}
      data-testid="monument-map"
    >
      <div className="shrink-0 px-4 pb-2 pt-4 text-center">
        <p className={monumentType.label} style={{ color: monument.ink }}>{hero.label}</p>
        <button
          type="button"
          onClick={() => setMapOpen(true)}
          className={`relative mt-1 ${monumentType.monumentSm}`}
          style={{ color: monument.ink }}
        >
          <span className="command-hero-bloom command-hero-glow" aria-hidden="true" />
          <span className="relative" data-testid="map-gps-count">{hero.amount}</span>
        </button>
        <p className={`mt-1 ${monumentType.subline}`} style={{ color: monument.inkMuted }} data-testid="map-gps-subline">{hero.subline}</p>
        <div className="mt-2 flex items-center justify-center gap-2">
          <MapLocationSelect
            value={viewingLocal ? 'local' : marketCityId}
            townLabel={townLabel}
            nearestMarketName={localMap.nearestMarket?.name || null}
            onChange={handleFocusChange}
          />
        </div>
      </div>

      <div className="relative min-h-[240px] min-w-0 flex-1 px-3 pb-2">
        <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-white/50">Loading map…</div>}>
          <CommandMapPreview
            fleet={fleet}
            realFleet={realFleet}
            totalEarnings={totalEarnings}
            syncState={syncState}
            teslaConnected={teslaConnected}
            mock={mock}
            preview={preview}
            hubs={mapHubs}
            spots={ops.spots}
            fallbackView={fallbackView}
            superchargers={visibleChargers}
            fitChargers={viewingLocal}
            focusPoint={focusPoint}
            mapHeightClass="h-full"
            bare
            flush
            showChromeFooter={false}
          />
        </Suspense>
      </div>

      <div className="relative z-10 max-h-[46%] min-w-0 shrink-0 overflow-y-auto" style={{ backgroundColor: monument.canvas }}>
        <NearbyLocalCard
          townLabel={townLabel}
          nearestMarketId={localMap.nearestMarket?.id || marketCityId}
          nearestMarketName={localMap.nearestMarket?.name || cityById(marketCityId).name}
          chargers={localMap.chargers}
          hubsOpen={hubsOpen}
          onToggleHubs={() => setHubsOpen((open) => !open)}
          onOpenFullMap={() => setMapOpen(true)}
          onFocusCharger={(site) => setFocusPoint(site)}
          selectedMarketId={viewingLocal ? 'local' : marketCityId}
          vehicles={locatedVehicles}
        />
        {hubsOpen && (
          <div className="max-h-40 overflow-y-auto px-4 pb-2">
            <HubReachPanel
              vehicles={locatedVehicles}
              homeCity={marketCityId}
              spots={ops.spots}
              preview={preview}
              onAddSpot={(spot) => update({ spots: [...ops.spots, spot] })}
              onRemoveSpot={(id) => update({ spots: ops.spots.filter((spot) => spot.id !== id) })}
            />
          </div>
        )}
        {teslaConnectNeeded ? (
          <div className="px-5 pb-3 text-center">
            <p className={monumentType.actionLine} style={{ color: monument.ink }} data-testid="monument-action-line">
              {TESLA_CONNECT_COPY}
            </p>
            <button
              type="button"
              onClick={() => startTeslaOAuth('overview')}
              className={`mt-2 ${monumentType.actionLink}`}
              style={{ color: monument.action }}
            >
              Connect Tesla
            </button>
          </div>
        ) : null}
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
        superchargers={visibleChargers}
        fitChargers={viewingLocal}
        focusPoint={focusPoint}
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
