import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFleetAuthStatus } from '../auth/FleetAuthContext';
import { monument } from '../components/monument/monumentTokens';
import { clearLocalComplianceState } from '../services/betaCompliance';
import { getFleetOsSession, logoutFleetOsAccount } from '../services/sessionService';
import { startTeslaOAuth } from '../services/teslaHealthService';
import { getTeslaVehicles } from '../services/teslaService';
import {
  TODAY_SYNC_SUCCESS_MESSAGE,
  TODAY_WAKE_TIMEOUT_MESSAGE,
  WAKE_PROGRESS_SYNCING,
  WAKE_PROGRESS_WAKING,
  WAKE_SUCCESS_MESSAGE,
  WAKE_TIMEOUT_MESSAGE,
  vehicleNeedsWake,
  wakeAndSyncTeslaVehicle,
} from '../services/teslaWakeSync';
import { getFleetMonumentStatusCopy, needsTeslaConnect } from '../utils/teslaConnectState';
import {
  findVehicleByCab,
  getAccountSheetPayload,
  getAssetSheetPayload,
  getGrowSheetPayload,
  getMonumentAction,
  getMonumentTake,
  getTodayDetailPayload,
  getTopEarner,
  isTeslaConnected,
} from '../utils/monumentUtils';
import { getTelemetryFocusTarget, getTelemetrySheetPayload } from '../utils/telemetryUtils';
import { getCommandFleetStatusStrip } from '../utils/vehicleDisplayUtils';
import { getExpansionRecommendation, getGrowHero } from '../utils/networkIntelligenceUtils';

export const FLEET_WAKE_CONFIRM = {
  title: 'Wake vehicle?',
  body: 'This asks Tesla to bring your Cybercab online. It may use vehicle power. After wake, OwnerFleet refreshes telemetry automatically.',
  primaryLabel: 'Wake & sync',
};

export default function useMonumentCommand({
  fleet = [],
  realFleet = [],
  realSyncStatus = null,
  isLoadingReal = false,
  commandQueue = [],
  onQueueCommand = () => {},
  onNavigate = () => {},
  onSync = () => {},
}) {
  const { user } = useFleetAuthStatus();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [assetOpen, setAssetOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [todayOpen, setTodayOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [nudging, setNudging] = useState(false);
  const [staging, setStaging] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [actionDone, setActionDone] = useState('');
  const [growCity, setGrowCity] = useState('Tampa');
  const [assetTarget, setAssetTarget] = useState(null);
  const [telemetryOpen, setTelemetryOpen] = useState(false);
  const [telemetryTarget, setTelemetryTarget] = useState(null);
  const [fleetBrowseOpen, setFleetBrowseOpen] = useState(false);
  const [fleetBrowseKey, setFleetBrowseKey] = useState('active');
  const [wakeConfirmOpen, setWakeConfirmOpen] = useState(false);
  const [wakeVehicle, setWakeVehicle] = useState(null);
  const [wakingFleet, setWakingFleet] = useState(false);
  const [wakeProgress, setWakeProgress] = useState('');
  const wakeInFlightRef = useRef(false);
  const [todaySyncing, setTodaySyncing] = useState(false);
  const [todaySyncProgress, setTodaySyncProgress] = useState('');
  const [todaySyncError, setTodaySyncError] = useState('');
  const todaySyncInFlightRef = useRef(false);

  const syncState = isLoadingReal ? 'loading' : (realSyncStatus?.state ?? 'idle');
  const [teslaAccountConnected, setTeslaAccountConnected] = useState(null);
  const teslaConnected = useMemo(
    () => teslaAccountConnected === true || isTeslaConnected(realFleet, realSyncStatus),
    [teslaAccountConnected, realFleet, realSyncStatus],
  );
  const teslaConnectNeeded = needsTeslaConnect({
    realFleet,
    realSyncStatus,
    teslaAccountConnected,
  });

  useEffect(() => {
    let cancelled = false;
    getFleetOsSession()
      .then((session) => {
        if (!cancelled) setTeslaAccountConnected(Boolean(session?.teslaConnected));
      })
      .catch(() => {
        if (!cancelled) setTeslaAccountConnected(null);
      });
    return () => {
      cancelled = true;
    };
  }, [realSyncStatus?.state, realFleet.length]);

  const totalEarnings = realFleet.reduce((sum, vehicle) => sum + (Number(vehicle.revenue) || 0), 0);
  const take = useMemo(
    () => getMonumentTake(fleet, realFleet, totalEarnings, syncState),
    [fleet, realFleet, totalEarnings, syncState],
  );

  const action = useMemo(
    () => getMonumentAction(fleet, realFleet, realSyncStatus, commandQueue, totalEarnings),
    [fleet, realFleet, realSyncStatus, commandQueue, totalEarnings],
  );

  const strip = useMemo(
    () => getCommandFleetStatusStrip(fleet, realFleet, totalEarnings, syncState),
    [fleet, realFleet, totalEarnings, syncState],
  );

  const expansion = useMemo(() => getExpansionRecommendation(fleet), [fleet]);
  const growHero = useMemo(() => getGrowHero(expansion), [expansion]);
  const fleetCity = useMemo(() => {
    const city = fleet.find((vehicle) => vehicle.city)?.city;
    return city ? String(city).split(',')[0].trim() : 'Orlando';
  }, [fleet]);

  const assetPayload = useMemo(
    () => getAssetSheetPayload(fleet, realFleet, totalEarnings, syncState, assetTarget),
    [fleet, realFleet, totalEarnings, syncState, assetTarget],
  );

  const growPayload = useMemo(
    () => getGrowSheetPayload(fleet, growCity),
    [fleet, growCity],
  );

  const todayPayload = useMemo(
    () => getTodayDetailPayload(fleet, realFleet, totalEarnings, syncState, take.amount),
    [fleet, realFleet, totalEarnings, syncState, take.amount],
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

  const actionLine = actionDone || action.line.replace(/\.$/, '');
  const offline = Number(strip.offline?.value) || 0;
  const fleetAsleep = realFleet.length > 0 && offline > 0;
  const fleetStatusCopy = getFleetMonumentStatusCopy({
    realFleet,
    realSyncStatus,
    isLoadingReal,
    teslaAccountConnected,
    fleetCity,
    offline,
    strip,
  });

  const startTeslaConnect = useCallback(() => {
    const result = startTeslaOAuth('overview');
    if (result?.ok === false) {
      setActionDone(result.message || 'Unable to start Tesla sign-in. Please try again.');
      window.setTimeout(() => setActionDone(''), 5000);
    }
  }, []);

  const syncOrConnectTesla = useCallback((options = { force: true }) => {
    if (teslaConnectNeeded) {
      startTeslaConnect();
      return Promise.resolve(null);
    }
    return onSync(options);
  }, [onSync, startTeslaConnect, teslaConnectNeeded]);

  const syncTodayVehicle = useCallback(async (vehicle = null) => {
    if (todaySyncInFlightRef.current || wakingFleet) return null;
    if (teslaConnectNeeded) {
      startTeslaConnect();
      return null;
    }

    const target = vehicle
      || realFleet.find((item) => vehicleNeedsWake(item))
      || realFleet[0]
      || null;
    const needsWake = Boolean(target && vehicleNeedsWake(target));

    todaySyncInFlightRef.current = true;
    setTodaySyncing(true);
    setTodaySyncError('');
    setTodaySyncProgress(needsWake ? WAKE_PROGRESS_WAKING : WAKE_PROGRESS_SYNCING);

    try {
      if (needsWake) {
        await wakeAndSyncTeslaVehicle(target, {
          onProgress: (message) => {
            setTodaySyncProgress(message);
          },
          fetchVehicles: async () => {
            const synced = await syncOrConnectTesla({ force: true });
            if (Array.isArray(synced)) return synced;
            return getTeslaVehicles({ force: true });
          },
        });
      } else {
        await syncOrConnectTesla({ force: true });
      }
      setTodaySyncProgress(TODAY_SYNC_SUCCESS_MESSAGE);
      window.setTimeout(() => {
        setTodaySyncProgress((current) => (current === TODAY_SYNC_SUCCESS_MESSAGE ? '' : current));
      }, 4000);
      return true;
    } catch (error) {
      const message = error?.code === 'TESLA_WAKE_TIMEOUT'
        ? TODAY_WAKE_TIMEOUT_MESSAGE
        : (error?.message || TODAY_WAKE_TIMEOUT_MESSAGE);
      setTodaySyncProgress('');
      setTodaySyncError(message);
      window.setTimeout(() => setTodaySyncError(''), 7000);
      return null;
    } finally {
      todaySyncInFlightRef.current = false;
      setTodaySyncing(false);
    }
  }, [realFleet, startTeslaConnect, syncOrConnectTesla, teslaConnectNeeded, wakingFleet]);

  const openAssetSheet = (target = null) => {
    setAssetTarget(target || getTopEarner(fleet, realFleet, totalEarnings, syncState));
    setAssetOpen(true);
  };

  const openTelemetrySheet = (preferredCab = null) => {
    const target = getTelemetryFocusTarget(
      fleet,
      realFleet,
      totalEarnings,
      syncState,
      preferredCab || action.secondary?.cab,
    );
    if (!target?.vehicle) return;
    setTelemetryTarget(target);
    setTelemetryOpen(true);
  };

  const telemetryPayload = useMemo(
    () => getTelemetrySheetPayload(telemetryTarget?.vehicle, telemetryTarget?.cab, realSyncStatus),
    [telemetryTarget, realSyncStatus],
  );

  const wakeTarget = useMemo(
    () => getTelemetryFocusTarget(fleet, realFleet, totalEarnings, syncState),
    [fleet, realFleet, totalEarnings, syncState],
  );

  const requestWake = useCallback((vehicle) => {
    if (wakeInFlightRef.current || wakingFleet) return;
    setWakeVehicle(vehicle || wakeTarget?.vehicle || null);
    setWakeConfirmOpen(true);
  }, [wakeTarget, wakingFleet]);

  const handleWakeConfirm = async () => {
    if (wakeInFlightRef.current || wakingFleet) return;

    const vehicle = wakeVehicle || wakeTarget?.vehicle;
    if (!vehicle) {
      setActionDone('No Tesla is available to wake.');
      window.setTimeout(() => setActionDone(''), 5000);
      return;
    }

    wakeInFlightRef.current = true;
    setWakingFleet(true);
    setWakeProgress(WAKE_PROGRESS_WAKING);
    setActionDone(WAKE_PROGRESS_WAKING);
    try {
      await wakeAndSyncTeslaVehicle(vehicle, {
        onProgress: (message) => {
          setWakeProgress(message);
          setActionDone(message);
        },
        fetchVehicles: async () => {
          const synced = await syncOrConnectTesla({ force: true });
          if (Array.isArray(synced)) return synced;
          return getTeslaVehicles({ force: true });
        },
      });
      setWakeConfirmOpen(false);
      setWakeVehicle(null);
      setWakeProgress('');
      setActionDone(WAKE_SUCCESS_MESSAGE);
      window.setTimeout(() => setActionDone(''), 5000);
    } catch (error) {
      setWakeProgress('');
      setActionDone(error.message || WAKE_TIMEOUT_MESSAGE);
      window.setTimeout(() => setActionDone(''), 7000);
    } finally {
      wakeInFlightRef.current = false;
      setWakingFleet(false);
    }
  };

  const pages = useMemo(() => [
    {
      id: 'today',
      hero: {
        label: take.label,
        amount: take.amount,
        subline: take.subline,
        labelColor: take.projected ? monument.projected : monument.inkMuted,
      },
      footer: {
        line: actionLine,
        doItLabel: 'Do it',
        secondaryLabel: action.secondary?.label,
        onSecondary: () => openAssetSheet(),
      },
    },
    {
      id: 'fleet',
      hero: {
        label: 'FLEET',
        amount: `${strip.active?.value || 0}/${strip.total || realFleet.length || 0}`,
        subline: fleetStatusCopy.heroSubline,
        labelColor: monument.ink,
      },
      footer: fleetAsleep
        ? {
          line: wakingFleet
            ? (wakeProgress || actionDone || WAKE_PROGRESS_WAKING)
            : (actionDone || 'CAB asleep — last known battery can load without waking. Wake only for live GPS.'),
          doItLabel: wakingFleet ? (wakeProgress || WAKE_PROGRESS_WAKING) : 'Wake & sync',
          onDoItOverride: () => {
            if (wakingFleet || isLoadingReal) return;
            requestWake();
          },
          secondaryLabel: 'Sync now',
          onSecondary: () => syncOrConnectTesla({ force: true }),
          tertiaryLabel: 'View telemetry',
          onTertiary: () => openTelemetrySheet(),
        }
        : {
          line: actionDone || fleetStatusCopy.footerLine,
          doItLabel: fleetStatusCopy.doItLabel,
          onDoItOverride: fleetStatusCopy.action === 'connect'
            ? startTeslaConnect
            : fleetStatusCopy.action === 'sync' || fleetStatusCopy.action === 'command'
              ? () => syncOrConnectTesla({ force: true })
              : null,
          secondaryLabel: realFleet.length > 0 ? 'Add vehicle' : null,
          onSecondary: realFleet.length > 0 ? () => onNavigate('add-vehicle') : null,
          tertiaryLabel: realFleet.length > 0 ? 'View telemetry' : null,
          onTertiary: realFleet.length > 0 ? () => openTelemetrySheet() : null,
        },
      showFleetPanel: true,
    },
    {
      id: 'grow',
      hero: {
        label: 'GROW',
        amount: growHero.amount,
        subline: growHero.subline,
        labelColor: monument.inkMuted,
      },
      footer: {
        line: growHero.line,
        doItLabel: 'Explore',
        secondaryLabel: null,
        onSecondary: null,
      },
    },
  ], [take, actionLine, action.secondary, strip, realFleet.length, fleetCity, offline, fleetAsleep, growHero, fleetStatusCopy, isLoadingReal, wakingFleet, wakeProgress, teslaConnectNeeded, onSync, onNavigate, startTeslaConnect, syncOrConnectTesla, actionDone, requestWake]);

  const handleHeroTap = (pageId) => {
    if (pageId === 'grow') {
      setGrowCity('Tampa');
      setExploreOpen(true);
      return;
    }
    setTodayOpen(true);
  };

  const handleDoIt = (pageId) => {
    if (pageId === 'grow') {
      setGrowCity('Tampa');
      setExploreOpen(true);
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    const { confirm } = action;
    setConfirming(true);
    try {
      onQueueCommand(confirm.command, confirm.priority);
      setActionDone('Charge plan queued.');
      setConfirmOpen(false);
      window.setTimeout(() => setActionDone(''), 4000);
    } finally {
      setConfirming(false);
    }
  };

  const handleNudgeRoute = async () => {
    if (!assetPayload?.nudgeCommand) return;
    setNudging(true);
    try {
      onQueueCommand(assetPayload.nudgeCommand, 'NORMAL');
      setAssetOpen(false);
      setActionDone('Route nudge queued.');
      window.setTimeout(() => setActionDone(''), 4000);
    } finally {
      setNudging(false);
    }
  };

  const handleStagePlan = async () => {
    if (!growPayload?.command) {
      setExploreOpen(false);
      return;
    }
    setStaging(true);
    try {
      onQueueCommand(growPayload.command, 'NORMAL');
      setExploreOpen(false);
      setActionDone(`${growPayload.city} plan queued.`);
      window.setTimeout(() => setActionDone(''), 4000);
    } finally {
      setStaging(false);
    }
  };

  const handleCompareMarket = () => {
    setGrowCity(growPayload.compareCity);
  };

  const handleLedgerRow = (row) => {
    if (!row?.cab || row.cab === 'Fleet' || row.cab === 'MCO') return;
    const target = findVehicleByCab(row.cab, fleet, realFleet, totalEarnings, syncState);
    setTodayOpen(false);
    openAssetSheet(target);
  };

  const handleFleetStatusSelect = (tileKey) => {
    setFleetBrowseKey(tileKey);
    setFleetBrowseOpen(true);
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

  return {
    pages,
    action,
    strip,
    syncState,
    totalEarnings,
    teslaConnected,
    teslaAccountConnected,
    teslaConnectNeeded,
    startTeslaConnect,
    syncOrConnectTesla,
    syncTodayVehicle,
    todaySyncing,
    todaySyncProgress,
    todaySyncError,
    accountPayload,
    assetPayload,
    growPayload,
    todayPayload,
    telemetryPayload,
    confirmOpen,
    setConfirmOpen,
    assetOpen,
    setAssetOpen,
    exploreOpen,
    setExploreOpen,
    todayOpen,
    setTodayOpen,
    accountOpen,
    setAccountOpen,
    confirming,
    nudging,
    staging,
    signingOut,
    fleetBrowseOpen,
    setFleetBrowseOpen,
    fleetBrowseKey,
    handleHeroTap,
    handleDoIt,
    handleConfirm,
    handleNudgeRoute,
    handleStagePlan,
    handleCompareMarket,
    handleLedgerRow,
    handleFleetStatusSelect,
    handleSignOut,
    handleWakeConfirm,
    requestWake,
    openAssetSheet,
    openTelemetrySheet,
    telemetryOpen,
    setTelemetryOpen,
    wakeConfirmOpen,
    setWakeConfirmOpen,
    wakingFleet,
    wakeProgress,
  };
}
