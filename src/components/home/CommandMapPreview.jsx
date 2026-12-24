import { useEffect, useMemo, useRef, useState } from 'react';
import Map, { Layer, Marker, Source } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Zap } from 'lucide-react';
import HeatmapLayer from '../HeatmapLayer';
import heatmapData from '../../data/heatmapData';
import demandZones from '../../data/demandZones';
import { AppSection } from '../shell';
import { radius } from '../../design/roboagentTokens';
import { monument, monumentType } from '../monument/monumentTokens';
import { isMockPreviewEnabled } from '../../utils/mockPreview';
import {
  getMapEmptyCopy,
  getMapLocatedVehicles,
  getMapMarkerTone,
  getMapTruthSource,
  getMapVehicleLabel,
  getMapViewState,
  isVehicleMoving,
  shouldShowMapDemoOverlays,
} from '../../utils/mapTruthUtils';
import {
  MAPBOX_REFRESH_EVENT,
  mapContainerHasSize,
  mapContainerIsVisible,
  refreshMapboxMap,
} from '../../utils/mapCanvasLifecycle';

function MapChrome({ total, active, mock }) {
  return (
    <div className="pointer-events-none absolute bottom-0 left-0 right-0 flex items-center justify-between gap-2 bg-gradient-to-t from-[#08090B] via-[#08090B]/80 to-transparent px-5 pb-4 pt-10">
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/90">
        {mock ? 'Demo' : 'Live'}
        <span className="text-white/45"> · </span>
        {total} vehicle{total === 1 ? '' : 's'}
        <span className="text-white/45"> · </span>
        {active} active
      </p>
      <div className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.12em] text-white/70">
        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#5ED4C8]" />Active</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#C4A35A]" />Charge</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#C45C4A]" />Off</span>
      </div>
    </div>
  );
}

function DemandZonesLayer() {
  const geojson = useMemo(() => ({
    type: 'FeatureCollection',
    features: demandZones.map((zone) => ({
      type: 'Feature',
      properties: {
        color: zone.color,
        demand: zone.demand,
        name: zone.name,
      },
      geometry: {
        type: 'Point',
        coordinates: [zone.longitude, zone.latitude],
      },
    })),
  }), []);

  return (
    <Source id="command-demand-zones" type="geojson" data={geojson}>
      <Layer
        id="command-demand-zone-glow"
        type="circle"
        paint={{
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            8,
            18,
            10,
            36,
            12,
            58,
          ],
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.34,
          'circle-blur': 0.45,
        }}
      />
    </Source>
  );
}

function DemandZoneLabel({ zone }) {
  const shortName = zone.name.includes('Airport') ? 'MCO' : zone.name.split(' ')[0];
  const surge = Math.round(zone.demand * 0.26);
  const hourlyEst = Math.round((zone.profitability || 75) * (zone.surgeMultiplier || 1.2) * 3.8);

  return (
    <div className="pointer-events-none -translate-y-2 whitespace-nowrap rounded-lg border border-white/15 bg-slate-950/92 px-2.5 py-1.5 shadow-lg shadow-black/30">
      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-cyan-200">{shortName}</p>
      <p className="text-[11px] font-bold text-emerald-300">~${hourlyEst}/hr</p>
      <p className="text-[10px] font-semibold text-white/75">+{surge}% demand</p>
      <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-amber-200/80">Demo</p>
    </div>
  );
}

function TripTracesLayer({ vehicles, zones }) {
  const geojson = useMemo(() => ({
    type: 'FeatureCollection',
    features: vehicles
      .filter(isVehicleMoving)
      .map((vehicle, index) => {
        const zone = zones[index % Math.max(zones.length, 1)];
        if (!zone) return null;
        return {
          type: 'Feature',
          properties: { id: vehicle.id },
          geometry: {
            type: 'LineString',
            coordinates: [
              [Number(vehicle.longitude), Number(vehicle.latitude)],
              [zone.longitude, zone.latitude],
            ],
          },
        };
      })
      .filter(Boolean),
  }), [vehicles, zones]);

  if (!geojson.features.length) return null;

  return (
    <Source id="command-trip-traces" type="geojson" data={geojson}>
      <Layer
        id="command-trip-trace-line"
        type="line"
        paint={{
          'line-color': '#38bdf8',
          'line-width': 2.5,
          'line-opacity': 0.6,
          'line-dasharray': [2, 2],
        }}
      />
    </Source>
  );
}

function LiveVehicleMarker({ vehicle, label }) {
  const tone = getMapMarkerTone(vehicle);
  const colorClass = tone === 'off' ? 'bg-[#ef4444]' : tone === 'charge' ? 'bg-[#eab308]' : 'bg-[#5ED4C8]';
  const isMoving = isVehicleMoving(vehicle);
  const isActive = tone === 'active';
  const isCharging = tone === 'charge';
  const statusWord = isMoving ? 'En route' : isCharging ? 'Charging' : isActive ? 'Active' : 'Offline';
  const battery = Number(vehicle?.battery);
  const batteryLabel = Number.isFinite(battery) ? ` · ${Math.round(battery)}%` : '';

  return (
    <div className="relative flex flex-col items-center" title={`${label}${batteryLabel} · ${statusWord}`}>
      {(isActive || isMoving) && (
        <span
          className={`absolute h-11 w-11 rounded-full opacity-40 ${isMoving ? 'animate-ping' : 'animate-pulse'} ${colorClass}`}
          aria-hidden="true"
        />
      )}
      <div
        className={`relative h-[18px] w-[18px] rounded-full border-2 border-white shadow-[0_0_16px_rgba(94,212,200,0.85)] ${colorClass} ${isMoving ? 'animate-bounce' : ''}`}
        style={isMoving ? { animationDuration: '2.4s' } : undefined}
      />
      <span className="mt-1 max-w-[8.5rem] truncate rounded-md bg-slate-950/92 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.04em] text-white shadow-sm">
        {label}{batteryLabel}
      </span>
    </div>
  );
}

function SuperchargerMarker({ site, focused = false }) {
  return (
    <div className="flex flex-col items-center" title={`${site.name}${site.milesLabel ? ` · ${site.milesLabel}` : ''}`}>
      <div
        className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-white shadow-[0_0_14px_rgba(224,180,92,0.7)] ${focused ? 'bg-[#F0C56A]' : 'bg-[#E0B45C]'}`}
      >
        <Zap className="h-3.5 w-3.5 text-[#1A1408]" aria-hidden="true" />
      </div>
      <span className="mt-1 max-w-[8.5rem] truncate rounded-md bg-slate-950/92 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.04em] text-amber-50 shadow-sm">
        {site.name}
      </span>
    </div>
  );
}

function MapEmptyState({ copy, mock }) {
  if (!copy) return null;
  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center px-6"
      data-testid="map-empty-state"
    >
      <div className="command-empty-radar" aria-hidden="true" />
      <div
        className="command-glass-tile relative z-10 max-w-sm rounded-[14px] border px-5 py-4 text-center"
        style={{ borderColor: monument.hairline }}
      >
        {mock && (
          <p className={`${monumentType.label} mb-2`} style={{ color: monument.projected }}>Demo preview</p>
        )}
        <p className={monumentType.sheetTitle} style={{ color: monument.ink }}>{copy.title}</p>
        <p className={`mt-2 ${monumentType.sheetBody}`} style={{ color: monument.ink }}>{copy.body}</p>
      </div>
    </div>
  );
}

export default function CommandMapPreview({
  fleet = [],
  realFleet = [],
  syncState = 'idle',
  onNavigate,
  activeCount = 0,
  totalCount = 0,
  mapHeightClass = 'h-[420px]',
  tier = 'primary',
  bare = false,
  flush = false,
  mock = isMockPreviewEnabled(),
  preview = false,
  teslaConnected = false,
  showChromeFooter = true,
  hubs = [],
  spots = [],
  fallbackView = null,
  superchargers = [],
  fitChargers = false,
  focusPoint = null,
  mapActive = true,
}) {
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
  const mapRef = useRef(null);
  const frameRef = useRef(null);
  const [mapMounted, setMapMounted] = useState(false);
  const [mapVisible, setMapVisible] = useState(false);
  const showDemoOverlays = shouldShowMapDemoOverlays(mock) && !preview;
  const source = useMemo(
    () => getMapTruthSource(fleet, realFleet, { mock, preview }),
    [fleet, realFleet, mock, preview],
  );
  const vehicles = useMemo(() => getMapLocatedVehicles(source), [source]);
  const fittedView = useMemo(
    () => getMapViewState(vehicles, {
      mock,
      preview,
      fallback: fallbackView,
      extraPoints: fitChargers ? superchargers : [],
    }),
    [vehicles, mock, preview, fallbackView, fitChargers, superchargers],
  );
  const fitKey = `${mock}:${preview}:${vehicles.map((vehicle) => `${vehicle.id}:${vehicle.latitude}:${vehicle.longitude}`).join('|')}:${(hubs || []).map((hub) => hub.id).join('|')}:${fitChargers ? (superchargers || []).map((site) => site.id).join('|') : ''}`;

  useEffect(() => {
    if (!focusPoint || !mapRef.current) return;
    const latitude = Number(focusPoint.latitude);
    const longitude = Number(focusPoint.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
    mapRef.current.flyTo?.({ center: [longitude, latitude], zoom: 12.2, duration: 700 });
  }, [focusPoint]);

  useEffect(() => {
    const node = frameRef.current;
    if (!node) return undefined;

    const syncVisibility = () => {
      const sized = mapContainerHasSize(node);
      const visible = Boolean(mapActive) && mapContainerIsVisible(node);
      setMapVisible(visible);
      if (visible && sized) {
        setMapMounted(true);
        refreshMapboxMap(mapRef);
      }
    };

    syncVisibility();

    const resizeObserver = typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => syncVisibility())
      : null;
    resizeObserver?.observe(node);

    const intersectionObserver = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(() => syncVisibility(), { threshold: [0, 0.01, 0.25, 0.6, 1] })
      : null;
    intersectionObserver?.observe(node);

    window.addEventListener('resize', syncVisibility);
    window.addEventListener(MAPBOX_REFRESH_EVENT, syncVisibility);
    const raf = window.requestAnimationFrame(syncVisibility);
    const timers = [50, 180, 420].map((delay) => window.setTimeout(syncVisibility, delay));

    return () => {
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener('resize', syncVisibility);
      window.removeEventListener(MAPBOX_REFRESH_EVENT, syncVisibility);
      window.cancelAnimationFrame(raf);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [mapActive]);

  useEffect(() => {
    if (!mapVisible || !mapMounted) return undefined;
    refreshMapboxMap(mapRef);
    const timers = [40, 160, 400].map((delay) => window.setTimeout(() => refreshMapboxMap(mapRef), delay));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [mapVisible, mapMounted, fitKey]);

  const featuredZones = useMemo(
    () => (showDemoOverlays ? [...demandZones].sort((a, b) => b.demand - a.demand).slice(0, 3) : []),
    [showDemoOverlays],
  );
  const total = totalCount || source.length;
  const active = activeCount || vehicles.filter((vehicle) => getMapMarkerTone(vehicle) === 'active').length;
  const emptyCopy = getMapEmptyCopy({
    mock,
    loading: syncState === 'loading',
    teslaConnected: teslaConnected || realFleet.length > 0,
    sourceCount: source.length,
    locatedCount: vehicles.length,
    preview,
  });
  const showEmpty = Boolean(emptyCopy) && vehicles.length === 0 && !showDemoOverlays && !(hubs.length || spots.length);

  const mapFrame = (
    <div className={flush ? 'flex h-full min-h-0 w-full flex-col' : bare ? 'w-full px-5' : `${radius.cardLg} bg-[#121316] p-px`}>
      <div
        ref={frameRef}
        className={`command-map-contrast relative min-h-0 overflow-hidden ${flush ? 'h-full min-h-0 flex-1' : bare ? 'rounded-[8px] border border-white/[0.08]' : `${radius.card} border border-white/[0.08]`} ${flush ? '' : mapHeightClass}`}
        data-testid="command-map-frame"
        data-map-canvas="true"
        data-map-mock={mock ? 'true' : 'false'}
        data-map-pins={String(vehicles.length)}
        data-map-active={mapActive ? 'true' : 'false'}
        data-map-visible={mapVisible ? 'true' : 'false'}
        data-map-mounted={mapMounted ? 'true' : 'false'}
      >
        {(showDemoOverlays || preview) && (
          <p
            className="pointer-events-none absolute left-4 top-4 z-20 rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em]"
            style={{ backgroundColor: monument.surface, color: monument.projected }}
            data-testid="map-demo-banner"
          >
            {preview ? 'Preview · sample data' : 'Demo preview'}
          </p>
        )}

        {!mapboxToken ? (
          <div className="absolute inset-0" style={{ backgroundColor: monument.canvas }}>
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(94,212,200,0.16),transparent_55%)]" />
            <div className="command-empty-radar opacity-70" aria-hidden="true" />
            {(hubs.length > 0 || vehicles.length > 0 || (superchargers || []).length > 0) && (
              <div className="absolute inset-x-4 top-4 z-10 max-h-[70%] overflow-y-auto rounded-xl border px-4 py-3" style={{ borderColor: monument.hairline, backgroundColor: 'rgba(8,9,11,0.88)' }}>
                <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>
                  Map tiles need a Mapbox token. Pins below are still listed.
                </p>
                <ul className="mt-2">
                  {vehicles.map((vehicle, index) => (
                    <li key={vehicle.id || index} className={monumentType.monoSm} style={{ color: monument.ink }}>
                      {getMapVehicleLabel(vehicle, index, { mock, preview })}
                      {Number.isFinite(Number(vehicle.battery)) ? ` · ${Math.round(Number(vehicle.battery))}%` : ''}
                    </li>
                  ))}
                  {(superchargers || []).slice(0, 3).map((site) => (
                    <li key={site.id} className={monumentType.monoSm} style={{ color: monument.inkMuted }}>
                      {site.name}{site.milesLabel ? ` · ${site.milesLabel}` : ''}
                    </li>
                  ))}
                  {hubs.map((hub) => (
                    <li key={hub.id} className={monumentType.monoSm} style={{ color: monument.ink }}>
                      {hub.name}{hub.statusLabel ? ` · ${hub.statusLabel}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : mapMounted ? (
          <Map
            key={fitKey}
            ref={mapRef}
            initialViewState={fittedView}
            mapStyle="mapbox://styles/mapbox/dark-v11"
            mapboxAccessToken={mapboxToken}
            style={{ width: '100%', height: '100%' }}
            attributionControl={false}
            touchPitch={false}
            onLoad={() => refreshMapboxMap(mapRef)}
          >
            {showDemoOverlays && <HeatmapLayer heatmapData={heatmapData} />}
            {showDemoOverlays && <DemandZonesLayer />}
            {showDemoOverlays && <TripTracesLayer vehicles={vehicles} zones={featuredZones} />}
            {showDemoOverlays && featuredZones.map((zone) => (
              <Marker
                key={zone.name}
                longitude={zone.longitude}
                latitude={zone.latitude}
                anchor="bottom"
              >
                <DemandZoneLabel zone={zone} />
              </Marker>
            ))}
            {(hubs || []).map((hub) => {
              const plannedPrivate = hub.status === 'planned' || /private|planned/i.test(hub.statusLabel || '');
              return (
                <Marker
                  key={hub.id}
                  longitude={Number(hub.longitude)}
                  latitude={Number(hub.latitude)}
                  anchor="bottom"
                >
                  <div className="flex flex-col items-center" title={`${hub.name} · ${hub.statusLabel || 'reference pin'}`}>
                    <div className={`h-3.5 w-3.5 rotate-45 border-2 border-white shadow-md ${plannedPrivate ? 'bg-[#E0B45C]' : 'bg-[#5ED4C8]'}`} />
                    <span className="mt-1 max-w-[10rem] truncate rounded-md bg-slate-950/88 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.04em] text-white shadow-sm">
                      {hub.name}
                    </span>
                    {hub.statusLabel ? (
                      <span className="mt-0.5 max-w-[10rem] truncate rounded-md bg-slate-950/80 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-amber-100/90 shadow-sm">
                        {hub.statusLabel}
                      </span>
                    ) : null}
                  </div>
                </Marker>
              );
            })}
            {(spots || []).map((spot) => (
              <Marker
                key={spot.id}
                longitude={Number(spot.longitude)}
                latitude={Number(spot.latitude)}
                anchor="bottom"
              >
                <div className="flex flex-col items-center" title={`${spot.name} · your spot`}>
                  <div className="h-3.5 w-3.5 rounded-sm border-2 border-white bg-[#E0B45C] shadow-md" />
                  <span className="mt-1 max-w-[9rem] truncate rounded-md bg-slate-950/88 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.04em] text-white shadow-sm">
                    {spot.name}
                  </span>
                </div>
              </Marker>
            ))}
            {(superchargers || []).map((site) => (
              <Marker
                key={site.id}
                longitude={Number(site.longitude)}
                latitude={Number(site.latitude)}
                anchor="bottom"
              >
                <SuperchargerMarker
                  site={site}
                  focused={focusPoint?.id === site.id}
                />
              </Marker>
            ))}
            {vehicles.map((vehicle, index) => (
              <Marker
                key={vehicle.id || getMapVehicleLabel(vehicle, index, { mock, preview })}
                longitude={Number(vehicle.longitude)}
                latitude={Number(vehicle.latitude)}
                anchor="bottom"
              >
                <LiveVehicleMarker
                  vehicle={vehicle}
                  label={getMapVehicleLabel(vehicle, index, { mock, preview })}
                />
              </Marker>
            ))}
          </Map>
        ) : (
          <div className="absolute inset-0" style={{ backgroundColor: monument.canvas }} data-testid="map-canvas-pending" />
        )}

        {showEmpty && <MapEmptyState copy={emptyCopy} mock={mock} />}
        {showChromeFooter && vehicles.length > 0 && (
          <MapChrome total={total} active={active} mock={mock} />
        )}
      </div>
    </div>
  );

  if (bare || flush) return mapFrame;

  return (
    <AppSection
      title={mock ? 'Demo Fleet Map' : 'Fleet Map'}
      actionLabel="Full map"
      onAction={() => onNavigate?.('map')}
      tier={tier}
      aria-label={mock ? 'Demo fleet map' : 'Fleet map'}
    >
      {mapFrame}
    </AppSection>
  );
}
