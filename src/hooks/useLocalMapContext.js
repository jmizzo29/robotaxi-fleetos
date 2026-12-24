import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchIpGeoOrigin, fetchLocalTown, fetchNearbySuperchargers } from '../services/localMapService';
import { resolveLocalTownSync } from '../utils/localTown';
import { nearestMarketCity } from '../utils/nearestCity';
import { originKey, pickVehicleGpsOrigin } from '../utils/vehicleGps';

export default function useLocalMapContext({
  vehicles = [],
  enabled = true,
} = {}) {
  const vehicleOrigin = pickVehicleGpsOrigin(vehicles);
  const vehicleKey = originKey(vehicleOrigin);
  const vehicleLatitude = vehicleOrigin?.latitude ?? null;
  const vehicleLongitude = vehicleOrigin?.longitude ?? null;
  const vehicleSnapshot = vehicleOrigin?.vehicle || null;
  const vehicleRef = useRef(vehicleSnapshot);

  const [ipOrigin, setIpOrigin] = useState(null);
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

  useEffect(() => {
    if (!enabled || vehicleKey) return undefined;

    let cancelled = false;
    fetchIpGeoOrigin().then((payload) => {
      if (!cancelled) setIpOrigin(payload);
    }).catch(() => {
      if (!cancelled) setIpOrigin(null);
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, vehicleKey]);

  const activeIpOrigin = vehicleKey ? null : ipOrigin;
  const ipLatitude = Number.isFinite(activeIpOrigin?.latitude) ? activeIpOrigin.latitude : null;
  const ipLongitude = Number.isFinite(activeIpOrigin?.longitude) ? activeIpOrigin.longitude : null;
  const originSource = vehicleKey ? 'vehicle' : (activeIpOrigin ? 'ip' : null);
  const originLatitude = vehicleKey ? vehicleLatitude : ipLatitude;
  const originLongitude = vehicleKey ? vehicleLongitude : ipLongitude;
  const origin = useMemo(() => {
    if (!Number.isFinite(originLatitude) || !Number.isFinite(originLongitude)) return null;
    return {
      latitude: originLatitude,
      longitude: originLongitude,
      source: originSource,
    };
  }, [originLatitude, originLongitude, originSource]);

  const nearestMarket = useMemo(() => {
    if (Number.isFinite(originLatitude) && Number.isFinite(originLongitude)) {
      return nearestMarketCity(originLatitude, originLongitude);
    }
    if (activeIpOrigin?.cityId) {
      return { id: activeIpOrigin.cityId, name: activeIpOrigin.cityName, distanceMiles: null };
    }
    return null;
  }, [originLatitude, originLongitude, activeIpOrigin]);

  const key = originKey({ latitude: originLatitude, longitude: originLongitude })
    || (activeIpOrigin?.town?.label ? `ip:${activeIpOrigin.town.label}` : '');
  const ipTownLabel = originSource === 'ip' ? (activeIpOrigin?.town?.label || null) : null;

  const syncTown = useMemo(() => {
    if (!enabled) return null;
    if (Number.isFinite(originLatitude) && Number.isFinite(originLongitude)) {
      return resolveLocalTownSync({
        latitude: originLatitude,
        longitude: originLongitude,
        vehicle: originSource === 'vehicle' ? vehicleSnapshot : null,
        geoRegion: ipTownLabel,
      });
    }
    return activeIpOrigin?.town || null;
  }, [enabled, originLatitude, originLongitude, originSource, ipTownLabel, activeIpOrigin, vehicleSnapshot]);

  useEffect(() => {
    if (!enabled || !key) return undefined;
    if (!Number.isFinite(originLatitude) || !Number.isFinite(originLongitude)) {
      return undefined;
    }

    let cancelled = false;

    fetchLocalTown({
      latitude: originLatitude,
      longitude: originLongitude,
      vehicle: originSource === 'vehicle' ? vehicleRef.current : null,
      geoRegion: ipTownLabel,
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
  }, [enabled, key, originLatitude, originLongitude, originSource, ipTownLabel]);

  const town = resolvedTown.key === key && resolvedTown.town
    ? resolvedTown.town
    : (syncTown || (key && activeIpOrigin?.town) || null);
  const chargers = chargerState.key === key ? chargerState.sites : [];
  const chargerSource = chargerState.key === key ? chargerState.source : null;
  const waitingForOrigin = enabled && !vehicleKey && !activeIpOrigin;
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
    townLabel: town?.label || null,
    nearestMarket,
    chargers,
    chargerSource,
    chargersStatus,
  };
}
