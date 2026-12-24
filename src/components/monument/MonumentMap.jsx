import { Suspense, lazy, useMemo, useState } from 'react';
import { useFleetAuthStatus } from '../../auth/FleetAuthContext';
import useLocalMapContext from '../../hooks/useLocalMapContext';
import useOwnerOps from '../../hooks/useOwnerOps';
import { cityById, hubsForCity } from '../../data/robotaxiMarkets';
import MapLocationSelect from './MapLocationSelect';
import NearbyLocalCard from './NearbyLocalCard';
import { getMapTruthSource, getMapLocatedVehicles } from '../../utils/mapTruthUtils';
import { hydrateFleetWithCachedGps } from '../../services/vehicleGpsCache';
import { readSavedHomeCity } from '../../utils/mapLocationPriority';
import AccountSheet from './AccountSheet';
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
  mapActive = true,
}) {
  const { user } = useFleetAuthStatus();
  const { ops, chooseHomeCity } = useOwnerOps();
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
  const hydratedRealFleet = useMemo(
    () => hydrateFleetWithCachedGps(realFleet),
    [realFleet],
  );
  const totalEarnings = hydratedRealFleet.reduce((sum, vehicle) => sum + (Number(vehicle.revenue) || 0), 0);
  const locatedVehicles = useMemo(
    () => getMapLocatedVehicles(getMapTruthSource(fleet, hydratedRealFleet, { mock, preview })),
    [fleet, hydratedRealFleet, mock, preview],
  );
  const savedHomeCity = readSavedHomeCity();
  const localMap = useLocalMapContext({
    vehicles: locatedVehicles.length ? locatedVehicles : hydratedRealFleet,
    enabled: !mock,
    homeCity: ops.homeCity,
    homeCitySaved: Boolean(savedHomeCity) || Boolean(ops.homeCity && ops.homeCity !== 'all'),
  });
  const viewingLocal = mapFocus === 'local' && (locatedVehicles.length > 0 || Boolean(localMap.origin) || Boolean(localMap.townLabel));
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
    () => getMapMonumentHero(fleet, hydratedRealFleet, totalEarnings, syncState, { mock, townLabel }),
    [fleet, hydratedRealFleet, totalEarnings, syncState, mock, townLabel],
  );

  const accountPayload = useMemo(
    () => getAccountSheetPayload({
      userName: user?.fullName || user?.firstName || 'OwnerFleet Owner',
      fleet,
      realFleet: hydratedRealFleet,
      realSyncStatus,
    }),
    [user, fleet, hydratedRealFleet, realSyncStatus],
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
      <div className="shrink-0 px-4 pb-1.5 pt-3 text-center">
        <p className={monumentType.label} style={{ color: monument.ink }} data-testid="monument-tab-header">{hero.label}</p>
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
        {localMap.originSource === 'cached' ? (
          <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }} data-testid="map-location-source">
            Last-known parked location · car asleep
          </p>
        ) : null}
        {localMap.originSource === 'home' ? (
          <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }} data-testid="map-location-source">
            Using saved Home City until the car reports GPS
          </p>
        ) : null}
        {localMap.canUsePhoneGps ? (
          <button
            type="button"
            onClick={() => localMap.requestPhoneGps()}
            className={`mt-1 ${monumentType.actionLink}`}
            style={{ color: monument.action }}
            data-testid="map-use-phone-gps"
          >
            {localMap.phoneGpsStatus === 'loading' ? 'Locating phone…' : 'Use phone GPS'}
          </button>
        ) : null}
      </div>

      <div className="relative min-h-[240px] min-w-0 flex-1 px-3 pb-2">
        <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-white/50">Loading map…</div>}>
          <CommandMapPreview
            fleet={fleet}
            realFleet={hydratedRealFleet}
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
            mapActive={mapActive}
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
          chargersStatus={localMap.chargersStatus}
          locationSource={localMap.originSource}
        />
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
        realFleet={hydratedRealFleet}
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
