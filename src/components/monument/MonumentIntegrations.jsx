import { useEffect, useMemo, useState } from 'react';
import { useFleetAuthStatus } from '../../auth/FleetAuthContext';
import AccountSheet from './AccountSheet';
import ConfirmActionSheet from './ConfirmActionSheet';
import IntegrationDetailSheet from './IntegrationDetailSheet';
import IntegrationsMonumentPanel from './IntegrationsMonumentPanel';
import MonumentActionFooter from './MonumentActionFooter';
import MonumentHero from './MonumentHero';
import MonumentBottomChrome from './MonumentBottomChrome';
import { monument } from './monumentTokens';
import { clearLocalComplianceState } from '../../services/betaCompliance';
import { getFleetOsSession, logoutFleetOsAccount } from '../../services/sessionService';
import { startTeslaOAuth } from '../../services/teslaHealthService';
import useMonumentTeslaDisconnect from '../../hooks/useMonumentTeslaDisconnect';
import { getAccountSheetPayload, isTeslaConnected } from '../../utils/monumentUtils';
import {
  getIntegrationDetail,
  getIntegrationsConvoy,
  getIntegrationsFooterLine,
  getIntegrationsHero,
} from '../../utils/integrationsMonumentUtils';

export default function MonumentIntegrations({
  fleet = [],
  realFleet = [],
  realSyncStatus = null,
  aiAnalysis = null,
  isLoadingReal = false,
  onNavigate = () => {},
  onSync = () => {},
  onDisconnect = null,
  embedded = false,
}) {
  const { user, isSignedIn, isAuthReady } = useFleetAuthStatus();
  const [sessionLive, setSessionLive] = useState(null);
  const knownSignedIn = Boolean(isSignedIn || user);
  const [accountOpen, setAccountOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailKey, setDetailKey] = useState('tesla');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (knownSignedIn || !isAuthReady) return undefined;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!cancelled) setSessionLive(false);
    }, 8000);
    getFleetOsSession()
      .then((session) => {
        if (!cancelled) setSessionLive(Boolean(session?.authenticated));
      })
      .catch(() => {
        if (!cancelled) setSessionLive(false);
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [knownSignedIn, isAuthReady]);

  const signedIn = knownSignedIn || sessionLive === true;
  const authPending = !knownSignedIn && sessionLive == null;

  const teslaConnected = useMemo(
    () => isTeslaConnected(realFleet, realSyncStatus),
    [realFleet, realSyncStatus],
  );
  const {
    confirmOpen,
    setConfirmOpen,
    disconnecting,
    confirmPayload,
    requestDisconnect,
    handleConfirm,
  } = useMonumentTeslaDisconnect(onDisconnect);

  const convoy = useMemo(
    () => getIntegrationsConvoy(realSyncStatus, aiAnalysis, { signedIn, authPending }),
    [realSyncStatus, aiAnalysis, signedIn, authPending],
  );
  const hero = useMemo(() => getIntegrationsHero(convoy), [convoy]);
  const footerLine = useMemo(() => getIntegrationsFooterLine(convoy), [convoy]);
  const detailPayload = useMemo(
    () => getIntegrationDetail(detailKey, convoy),
    [detailKey, convoy],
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
    <div className="flex h-full min-h-0 flex-col" style={{ backgroundColor: monument.canvas }}>
      <MonumentHero
        label={hero.label}
        amount={hero.amount}
        subline={hero.subline}
        amountColor="action"
        onTapAmount={() => {
          setDetailKey('tesla');
          setDetailOpen(true);
        }}
      />

      <IntegrationsMonumentPanel
        convoy={convoy}
        onSelectTile={(key) => {
          setDetailKey(key);
          setDetailOpen(true);
        }}
      />

      <MonumentActionFooter
        line={footerLine}
        doItLabel={teslaConnected ? 'Add vehicle' : 'Connect Tesla'}
        onDoIt={() => {
          if (teslaConnected) {
            onNavigate('add-vehicle');
            return;
          }
          startTeslaOAuth('overview');
        }}
        secondaryLabel={teslaConnected ? 'Disconnect Tesla' : null}
        onSecondary={teslaConnected ? requestDisconnect : undefined}
        tertiaryLabel={teslaConnected ? (isLoadingReal ? 'Syncing…' : 'Sync now') : null}
        onTertiary={teslaConnected ? () => onSync({ force: true }) : undefined}
      />

      {!embedded && (
      <MonumentBottomChrome
        utilityActive="integrations"
        onNavigate={onNavigate}
        onLongPress={() => setAccountOpen(true)}
      />
      )}

      <IntegrationDetailSheet
        open={detailOpen}
        payload={detailPayload}
        onClose={() => setDetailOpen(false)}
        showDisconnect={detailKey === 'tesla' && teslaConnected}
        onDisconnect={requestDisconnect}
        disconnecting={disconnecting}
      />

      <ConfirmActionSheet
        open={confirmOpen}
        payload={confirmPayload}
        confirming={disconnecting}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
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
