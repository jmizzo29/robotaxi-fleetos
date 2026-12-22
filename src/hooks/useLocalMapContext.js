import { useEffect, useMemo, useState } from 'react';
import { fetchLocalTown, fetchNearbySuperchargers } from '../services/localMapService';
import { resolveLocalTownSync } from '../utils/localTown';
import { nearestMarketCity } from '../utils/nearestCity';

function originKey(origin) {
  if (!origin) return '';
  return `${origin.latitude.toFixed(5)},${origin.longitude.toFixed(5)}`;
}

export default function useLocalMapContext({
  vehicles = [],
  enabled = true,
} = {}) {
  const origin = useMemo(() => {
    const located = (Array.isArray(vehicles) ? vehicles : []).find((vehicle) => (
      Number.isFinite(Number(vehicle?.latitude)) && Number.isFinite(Number(vehicle?.longitude))
    ));
    if (!located) return null;
    return {
      latitude: Number(located.latitude),
      longitude: Number(located.longitude),
      vehicle: located,
    };
  }, [vehicles]);

  const nearestMarket = useMemo(
    () => (origin ? nearestMarketCity(origin.latitude, origin.longitude) : null),
    [origin],
  );

  const key = originKey(origin);
  const syncTown = useMemo(() => {
    if (!enabled || !origin) return null;
    return resolveLocalTownSync({
      latitude: origin.latitude,
      longitude: origin.longitude,
      vehicle: origin.vehicle,
    });
  }, [enabled, origin]);

  const [resolvedTown, setResolvedTown] = useState({ key: '', town: null });
  const [chargerState, setChargerState] = useState({ key: '', sites: [], source: null });

  useEffect(() => {
    if (!enabled || !origin || !key) return undefined;

    let cancelled = false;

    fetchLocalTown({
      latitude: origin.latitude,
      longitude: origin.longitude,
      vehicle: origin.vehicle,
    }).then((nextTown) => {
      if (!cancelled && nextTown) setResolvedTown({ key, town: nextTown });
    }).catch(() => {});

    fetchNearbySuperchargers({
      latitude: origin.latitude,
      longitude: origin.longitude,
      limit: 8,
      radiusMiles: 40,
    }).then((payload) => {
      if (cancelled) return;
      setChargerState({
        key,
        sites: Array.isArray(payload?.sites) ? payload.sites : [],
        source: payload?.source || null,
      });
    }).catch(() => {
      if (!cancelled) setChargerState({ key, sites: [], source: null });
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, origin, key]);

  const town = resolvedTown.key === key && resolvedTown.town ? resolvedTown.town : syncTown;
  const chargers = chargerState.key === key ? chargerState.sites : [];
  const chargerSource = chargerState.key === key ? chargerState.source : null;

  return {
    origin,
    town,
    townLabel: town?.label || null,
    nearestMarket,
    chargers,
    chargerSource,
  };
}
