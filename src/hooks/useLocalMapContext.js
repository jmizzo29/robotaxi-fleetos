import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchIpGeoOrigin, fetchLocalTown, fetchNearbySuperchargers } from '../services/localMapService';
import { readGpsCoordinates } from '../services/homeCityDetect';
import { resolveLocalTownSync } from '../utils/localTown';
import {
  mapLocationOriginKey,
  originFromHomeCity,
  originFromIpGeo,
  originFromPhoneGps,
  originFromVehicleGps,
} from '../utils/mapLocationPriority';
import { nearestMarketCity } from '../utils/nearestCity';
import { readVehicleGps } from '../utils/vehicleGps';

export default function useLocalMapContext({
  vehicles = [],
  enabled = true,
  homeCity = null,
  homeCitySaved = false,
} = {}) {
  const liveVehicles = useMemo(
    () => (Array.isArray(vehicles) ? vehicles : []).filter((vehicle) => readVehicleGps(vehicle) && !vehicle?.gpsLastKnown),
    [vehicles],
  );
  const cachedVehicles = useMemo(
    () => (Array.isArray(vehicles) ? vehicles : []).filter((vehicle) => readVehicleGps(vehicle) && vehicle?.gpsLastKnown),
    [vehicles],
  );
  const liveOrigin = originFromVehicleGps(liveVehicles);
  const cachedOrigin = originFromVehicleGps(cachedVehicles, { cached: true });
  const vehicleOrigin = liveOrigin || cachedOrigin;
  const vehicleKey = mapLocationOriginKey(vehicleOrigin);
  const vehicleSnapshot = vehicleOrigin?.vehicle || null;
  const vehicleRef = useRef(vehicleSnapshot);

  const [ipOrigin, setIpOrigin] = useState(null);
  const [phoneOrigin, setPhoneOrigin] = useState(null);
  const [phoneGpsStatus, setPhoneGpsStatus] = useState('idle');
  const [resolvedTown, setResolvedTown] = useState({ key: '', town: null });
  const [chargerState, setChargerState] = useState({
    key: '',
    sites: [],
    source: null,
    status: 'idle',
  });

  useEffect(() => {
    vehicleRef.current = vehicleSnapshot;
  }, [vehicleSnapshot]);

  const homeOrigin = originFromHomeCity(homeCity, {
    saved: Boolean(homeCitySaved || (homeCity && homeCity !== 'all')),
  });
  const needsIpFallback = enabled && !vehicleKey && !phoneOrigin && !homeOrigin;

  useEffect(() => {
    if (!needsIpFallback) return undefined;

    let cancelled = false;
    fetchIpGeoOrigin().then((payload) => {
      if (!cancelled) setIpOrigin(payload);
    }).catch(() => {
      if (!cancelled) setIpOrigin(null);
    });

    return () => {
      cancelled = true;
    };
  }, [needsIpFallback]);

  const activeIpOrigin = needsIpFallback ? ipOrigin : null;
  const origin = useMemo(() => {
    if (liveOrigin) return liveOrigin;
    if (cachedOrigin) return cachedOrigin;
    const phone = originFromPhoneGps(phoneOrigin);
    if (phone) return phone;
    if (homeOrigin) return homeOrigin;
    return originFromIpGeo(activeIpOrigin);
  }, [liveOrigin, cachedOrigin, phoneOrigin, homeOrigin, activeIpOrigin]);

  const originSource = origin?.source || null;
  const originLatitude = origin?.latitude ?? null;
  const originLongitude = origin?.longitude ?? null;

  const nearestMarket = useMemo(() => {
    if (Number.isFinite(originLatitude) && Number.isFinite(originLongitude)) {
      return nearestMarketCity(originLatitude, originLongitude);
    }
    if (origin?.cityId) {
      return { id: origin.cityId, name: origin.cityName, distanceMiles: null };
    }
    if (activeIpOrigin?.cityId) {
      return { id: activeIpOrigin.cityId, name: activeIpOrigin.cityName, distanceMiles: null };
    }
    return null;
  }, [originLatitude, originLongitude, origin, activeIpOrigin]);

  const key = mapLocationOriginKey(origin)
    || (activeIpOrigin?.town?.label ? `ip:${activeIpOrigin.town.label}` : '');
  const ipTownLabel = originSource === 'ip' ? (activeIpOrigin?.town?.label || origin?.townLabel || null) : null;
  const fallbackTownLabel = originSource === 'home' || originSource === 'cached' || originSource === 'phone'
    ? (origin?.townLabel || vehicleSnapshot?.city || null)
    : null;

  const syncTown = useMemo(() => {
    if (!enabled) return null;
    if (Number.isFinite(originLatitude) && Number.isFinite(originLongitude)) {
      return resolveLocalTownSync({
        latitude: originLatitude,
        longitude: originLongitude,
        vehicle: originSource === 'vehicle' || originSource === 'cached' ? vehicleSnapshot : null,
        geoRegion: ipTownLabel || fallbackTownLabel,
      });
    }
    return activeIpOrigin?.town || null;
  }, [
    enabled,
    originLatitude,
    originLongitude,
    originSource,
    ipTownLabel,
    fallbackTownLabel,
    activeIpOrigin,
    vehicleSnapshot,
  ]);

  useEffect(() => {
    if (!enabled || !key) return undefined;
    if (!Number.isFinite(originLatitude) || !Number.isFinite(originLongitude)) {
      return undefined;
    }

    let cancelled = false;

    fetchLocalTown({
      latitude: originLatitude,
      longitude: originLongitude,
      vehicle: originSource === 'vehicle' || originSource === 'cached' ? vehicleRef.current : null,
      geoRegion: ipTownLabel || fallbackTownLabel,
    }).then((nextTown) => {
      if (!cancelled && nextTown) setResolvedTown({ key, town: nextTown });
    }).catch(() => {});

    fetchNearbySuperchargers({
      latitude: originLatitude,
      longitude: originLongitude,
      limit: 8,
      radiusMiles: 40,
    }).then((payload) => {
      if (cancelled) return;
      const sites = Array.isArray(payload?.sites) ? payload.sites : [];
      setChargerState({
        key,
        sites,
        source: payload?.source || null,
        status: sites.length ? 'ready' : 'empty',
      });
    }).catch(() => {
      if (!cancelled) {
        setChargerState({ key, sites: [], source: null, status: 'error' });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, key, originLatitude, originLongitude, originSource, ipTownLabel, fallbackTownLabel]);

  const requestPhoneGps = useCallback(async () => {
    setPhoneGpsStatus('loading');
    const coords = await readGpsCoordinates({ timeout: 10000 });
    const next = originFromPhoneGps(coords);
    if (!next) {
      setPhoneGpsStatus('error');
      return null;
    }
    setPhoneOrigin({ latitude: next.latitude, longitude: next.longitude });
    setPhoneGpsStatus('ready');
    return next;
  }, []);

  const town = resolvedTown.key === key && resolvedTown.town
    ? resolvedTown.town
    : (syncTown || (key && activeIpOrigin?.town) || (fallbackTownLabel ? { label: fallbackTownLabel } : null));
  const chargers = chargerState.key === key ? chargerState.sites : [];
  const chargerSource = chargerState.key === key ? chargerState.source : null;
  const waitingForOrigin = enabled && !origin && (needsIpFallback && !activeIpOrigin);
  const missingCoords = Boolean(key) && (!Number.isFinite(originLatitude) || !Number.isFinite(originLongitude));
  const chargersStatus = !enabled
    ? 'idle'
    : (waitingForOrigin
      ? 'loading'
      : (missingCoords
        ? 'empty'
        : (Boolean(key) && chargerState.key !== key
          ? 'loading'
          : (chargerState.key === key ? chargerState.status : 'idle'))));

  return {
    origin,
    originSource,
    town,
    townLabel: town?.label || fallbackTownLabel || null,
    nearestMarket,
    chargers,
    chargerSource,
    chargersStatus,
    phoneGpsStatus,
    requestPhoneGps,
    canUsePhoneGps: originSource !== 'vehicle',
  };
}
