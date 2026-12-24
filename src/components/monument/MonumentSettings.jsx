import { useEffect, useMemo, useState } from 'react';
import { useFleetAuthStatus } from '../../auth/FleetAuthContext';
import SignOutButton from '../SignOutButton';
import TeslaChargingScopeNotice from '../TeslaChargingScopeNotice';
import OwnerAlertToggle from './OwnerAlertToggle';
import { getFleetOsSession } from '../../services/sessionService';
import AccountSheet from './AccountSheet';
import AlertRulesSheet from './AlertRulesSheet';
import MonumentActionFooter from './MonumentActionFooter';
import MonumentHero from './MonumentHero';
import MonumentBottomChrome from './MonumentBottomChrome';
import OperationsLedgerStrip from './OperationsLedgerStrip';
import { monument, monumentType } from './monumentTokens';
import { getAccountSheetPayload, isTeslaConnected } from '../../utils/monumentUtils';
import {
  getSettingsFooterLine,
  getSettingsHero,
  getSettingsRows,
} from '../../utils/settingsMonumentUtils';
import useOwnerExceptionRules from '../../hooks/useOwnerExceptionRules';
import useAlertDelivery from '../../hooks/useAlertDelivery';
import useOwnerOps from '../../hooks/useOwnerOps';

export default function MonumentSettings({
  fleet = [],
  realFleet = [],
  realSyncStatus = null,
  onNavigate = () => {},
  onDisconnect = null,
  embedded = false,
  ownerAlert = null,
}) {
  const { user } = useFleetAuthStatus();
  const { ops } = useOwnerOps();
  const exceptionRules = useOwnerExceptionRules();
  const alertDelivery = useAlertDelivery({ homeCity: ops.homeCity, rules: exceptionRules.rules });
  const [accountOpen, setAccountOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [missingChargingScope, setMissingChargingScope] = useState(false);

  const teslaConnected = useMemo(
    () => isTeslaConnected(realFleet, realSyncStatus),
    [realFleet, realSyncStatus],
  );

  useEffect(() => {
    if (!teslaConnected) {
      return undefined;
    }
    let cancelled = false;
    getFleetOsSession()
      .then((session) => {
        if (!cancelled) setMissingChargingScope(session?.hasChargingCmds === false);
      })
      .catch(() => {
        if (!cancelled) setMissingChargingScope(false);
      });
    return () => {
      cancelled = true;
    };
  }, [teslaConnected]);

  const hero = useMemo(() => getSettingsHero(realFleet), [realFleet]);
  const rows = useMemo(() => getSettingsRows(realFleet), [realFleet]);
  const footerLine = useMemo(() => getSettingsFooterLine(), []);

  const accountPayload = useMemo(
    () => getAccountSheetPayload({
      userName: user?.fullName || user?.firstName || 'OwnerFleet Owner',
      fleet,
      realFleet,
      realSyncStatus,
    }),
    [user, fleet, realFleet, realSyncStatus],
  );

  return (
    <div className="flex h-full min-h-0 flex-col overflow-x-hidden" style={{ backgroundColor: monument.canvas }} data-testid="monument-settings">
      <div
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
        data-testid="settings-scroll"
        style={{
          paddingBottom: 'max(2.75rem, calc(env(safe-area-inset-bottom, 0px) + 1.75rem))',
        }}
      >
      <MonumentHero
        label={hero.label}
        amount={hero.amount}
        subline={hero.subline}
        amountColor={hero.healthy ? 'money' : 'projected'}
      />

      <OperationsLedgerStrip rows={rows} />

      {ownerAlert && (
        <OwnerAlertToggle
          enabled={ownerAlert.enabled}
          busy={ownerAlert.busy}
          permission={ownerAlert.permission}
          error={ownerAlert.error}
          onEnable={ownerAlert.enableAlerts}
          onDisable={ownerAlert.disableAlerts}
        />
      )}

      <div className="shrink-0 px-5 pb-3">
        <button
          type="button"
          onClick={() => setAlertsOpen(true)}
          className="flex w-full items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 text-left"
          style={{ borderColor: monument.hairline, backgroundColor: monument.surface }}
          data-testid="settings-email-alerts"
        >
          <div className="min-w-0">
            <p className={monumentType.ledgerLabel} style={{ color: monument.inkGhost }}>Email alerts</p>
            <p className={`mt-1 ${monumentType.sheetBody}`} style={{ color: monument.ink }}>
              {alertDelivery.prefs.emailEnabled
                ? 'On — OwnerFleet can email you when something actually matters.'
                : 'Off until you choose what reaches your inbox.'}
            </p>
          </div>
          <span className={monumentType.actionLink} style={{ color: monument.action }}>Open</span>
        </button>
      </div>

      <MonumentActionFooter
        line={footerLine}
        doItLabel="Privacy"
        onDoIt={() => onNavigate('privacy')}
        secondaryLabel="Terms"
        onSecondary={() => onNavigate('terms')}
      />

      {teslaConnected && missingChargingScope && (
        <div className="shrink-0 px-5 pb-2">
          <TeslaChargingScopeNotice compact />
        </div>
      )}

      <div
        className="sticky bottom-0 px-5 pt-2"
        style={{
          backgroundColor: monument.canvas,
          paddingBottom: 'max(1.25rem, calc(env(safe-area-inset-bottom, 0px) + 0.85rem))',
        }}
        data-testid="settings-log-out"
      >
        <SignOutButton
          label="Log out"
          compact
          onSignedOut={() => onNavigate('landing')}
          className="w-full min-h-12 rounded-full border border-[rgba(94,212,200,0.18)] bg-[#121316] px-5 py-3.5 text-center text-[13px] font-semibold uppercase tracking-[0.16em] text-[#F7F7F5] transition hover:bg-[#1A1B20] disabled:cursor-wait disabled:opacity-60"
        />
      </div>
      </div>

      {!embedded && (
      <MonumentBottomChrome
        utilityActive="settings"
        onNavigate={onNavigate}
        onLongPress={() => setAccountOpen(true)}
      />
      )}

      <AccountSheet
        open={accountOpen}
        payload={accountPayload}
        onClose={() => setAccountOpen(false)}
        onNavigate={onNavigate}
        teslaConnected={teslaConnected}
        onDisconnectTesla={onDisconnect}
      />

      <AlertRulesSheet
        open={alertsOpen}
        rules={exceptionRules.rules}
        deliveryPrefs={alertDelivery.prefs}
        signedInEmail={alertDelivery.signedInEmail}
        onClose={() => setAlertsOpen(false)}
        onChangeThreshold={(batteryLowPercent) => exceptionRules.updateRules({ batteryLowPercent })}
        onChangeDelivery={alertDelivery.updatePrefs}
      />
    </div>
  );
}
