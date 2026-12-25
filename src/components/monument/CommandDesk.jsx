import { useEffect, useMemo, useState } from 'react';
import useOwnerOps from '../../hooks/useOwnerOps';
import useOwnerExceptionRules from '../../hooks/useOwnerExceptionRules';
import useAlertDelivery from '../../hooks/useAlertDelivery';
import useOwnerBrief from '../../hooks/useOwnerBrief';
import { evaluateEmailAlerts } from '../../services/alertDeliveryService';
import { recordAlertDeliverySent } from '../../services/alertDeliveryStore';
import { hasTrustedFleetRevenue } from '../../utils/vehicleDisplayUtils';
import { COST_FIELDS, buildFleetEconomics, economicsToCsv, formatOwnerDollars } from '../../utils/ownerEconomics';
import { buildExceptionQueue } from '../../utils/exceptionQueue';
import { evaluateFleetExceptions } from '../../utils/ownerExceptionAlerts';
import {
  buildTodayFleetSnapshots,
  todaySnapshotMode,
  vehicleOdometerMiles,
} from '../../utils/todayFleetSnapshot';
import { appendOwnerActivity } from '../../services/ownerOpsStore';
import ExceptionQueue from './ExceptionQueue';
import CrewHandoff from './CrewHandoff';
import CityAlertStrip from './CityAlertStrip';
import LatestOwnerBriefCard from './LatestOwnerBriefCard';
import UnitEconomicsCalculator from './UnitEconomicsCalculator';
import MonumentActionFooter from './MonumentActionFooter';
import YourFleetTodayCard from './YourFleetTodayCard';
import TodayBreakEvenLine from './TodayBreakEvenLine';
import TodayExceptionAlerts from './TodayExceptionAlerts';
import AlertRulesSheet from './AlertRulesSheet';
import { monument, monumentType } from './monumentTokens';

function downloadCsv(filename, csv) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function CommandDesk({
  realFleet = [],
  totalEarnings = 0,
  syncState = 'idle',
  realSyncStatus = null,
  teslaConnectNeeded = false,
  teslaAccountConnected = null,
  footer,
  onDoIt,
  onViewVehicle,
  onWake,
  onQueueCharge,
  onOpenVehicle,
  onSync,
  syncProgress = '',
  syncError = '',
  onConnectTesla,
  onViewTelemetry,
  onSeeAllOwnerBrief,
  seeAllOwnerBriefLabel = 'See all in Network →',
  onOpenCostLedger,
  mock = false,
  preview = false,
}) {
  const { ops, update, chooseHomeCity } = useOwnerOps();
  const exceptionRules = useOwnerExceptionRules();
  const alertDelivery = useAlertDelivery({ homeCity: ops.homeCity, rules: exceptionRules.rules });
  const ownerBrief = useOwnerBrief();
  const [editing, setEditing] = useState(false);
  const [crewOpen, setCrewOpen] = useState(false);
  const [rescueFocusKey, setRescueFocusKey] = useState(null);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [selectedVehicleKey, setSelectedVehicleKey] = useState(null);
  const trusted = hasTrustedFleetRevenue(realFleet, totalEarnings, syncState);
  const economics = useMemo(
    () => buildFleetEconomics({ realFleet, totalEarnings, syncState, costs: ops.costs, trusted }),
    [realFleet, totalEarnings, syncState, ops.costs, trusted],
  );
  const queue = useMemo(
    () => buildExceptionQueue({
      realFleet,
      totalEarnings,
      syncState,
      trusted,
      costs: ops.costs,
      opsByVehicle: ops.vehicles,
      spots: ops.spots,
      mock,
      preview,
    }),
    [realFleet, totalEarnings, syncState, trusted, ops.costs, ops.vehicles, ops.spots, mock, preview],
  );
  const snapshotMode = todaySnapshotMode({
    realFleet,
    preview,
    teslaConnectNeeded,
    teslaAccountConnected,
  });
  const snapshots = useMemo(
    () => buildTodayFleetSnapshots(realFleet, { preview, realSyncStatus }),
    [realFleet, preview, realSyncStatus],
  );
  const selectedSnapshot = snapshots.find((item) => item.key === selectedVehicleKey) || snapshots[0] || null;
  const todayAlerts = useMemo(() => {
    if (preview || snapshotMode !== 'connected') return [];
    return evaluateFleetExceptions(realFleet, {
      rules: exceptionRules.rules,
      cleaning: exceptionRules.cleaning,
      dismissed: exceptionRules.dismissed,
      realSyncStatus,
    });
  }, [preview, snapshotMode, realFleet, exceptionRules.rules, exceptionRules.cleaning, exceptionRules.dismissed, realSyncStatus]);

  useEffect(() => {
    if (preview || !alertDelivery.prefs.emailEnabled) return undefined;
    let cancelled = false;
    evaluateEmailAlerts({
      vehicles: realFleet,
      briefItems: ownerBrief.items,
      prefs: alertDelivery.prefs,
      rules: exceptionRules.rules,
      homeCity: ops.homeCity,
      timeZone: alertDelivery.timeZone,
      sentKeys: alertDelivery.prefs.sentKeys,
      cleaning: exceptionRules.cleaning,
      dispatch: true,
    }).then((payload) => {
      if (cancelled) return;
      if (Array.isArray(payload?.sentKeys) && payload.sentKeys.length) {
        recordAlertDeliverySent(alertDelivery.userId, payload.sentKeys);
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    preview,
    alertDelivery.prefs,
    alertDelivery.timeZone,
    alertDelivery.userId,
    realFleet,
    ownerBrief.items,
    exceptionRules.rules,
    exceptionRules.cleaning,
    ops.homeCity,
  ]);

  const modeled = !economics.anyLiveGross;
  const amountColor = economics.headline == null
    ? monument.inkMuted
    : modeled
      ? monument.projected
      : monument.ink;

  const handleAction = (item) => {
    if (item.action === 'wake') {
      onWake?.(item.vehicle);
      return;
    }
    if (item.action === 'charge') {
      onQueueCharge?.(item.vehicle);
      return;
    }
    if (item.action === 'view') {
      onOpenVehicle?.(item.vehicle);
      return;
    }
    if (item.action === 'crew' || item.action === 'rescue') {
      setCrewOpen(true);
      setRescueFocusKey(item.action === 'rescue' ? item.key : null);
      return;
    }
    if (item.action === 'clear-downtime') {
      update({ vehicles: { [item.key]: { downtime: false, downtimeNote: '', downtimeSince: null } } });
      appendOwnerActivity([{
        ruleId: 'downtime',
        outcome: 'checked',
        mode: 'preview',
        text: `${item.vehicle?.name || 'Tesla'} marked available. Tesla was not contacted.`,
      }]);
      return;
    }
    if (item.action === 'costs') setEditing(true);
  };

  const handleTodayAlert = (alert) => {
    if (alert?.action === 'clean') {
      exceptionRules.markCleaned(alert.vehicleKey, {
        odometer: vehicleOdometerMiles(alert.vehicle),
        cleanedAt: new Date().toISOString(),
      });
      appendOwnerActivity([{
        ruleId: 'cleaning',
        outcome: 'checked',
        mode: preview ? 'preview' : 'live',
        text: `${alert.vehicleName || 'Tesla'} marked cleaned.`,
      }]);
      return;
    }
    if (alert?.action === 'sync') {
      onSync?.(alert.vehicle || selectedSnapshot?.vehicle);
    }
  };

  const exportPnl = () => {
    const csv = economicsToCsv(economics);
    downloadCsv(`ownerfleet-daily-pl-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-6 pb-12 sm:px-8 lg:px-10 lg:py-8 lg:pb-14" data-testid="command-workspace">
      <p
        className="-mb-4 text-[12px] leading-snug"
        style={{ color: monument.inkMuted }}
        data-testid="today-framing"
      >
        Your car, city status, and Owner Brief.
      </p>
      <div data-testid="today-car-first">
        <YourFleetTodayCard
          mode={snapshotMode}
          snapshots={snapshots}
          selectedKey={selectedSnapshot?.key}
          onSelectVehicle={setSelectedVehicleKey}
          onSync={() => onSync?.(selectedSnapshot?.vehicle)}
          onViewTelemetry={(vehicle) => onViewTelemetry?.(vehicle)}
          onConnect={onConnectTesla}
          syncing={syncState === 'loading' || Boolean(syncProgress && syncProgress !== 'Synced just now')}
          syncProgress={syncProgress}
          syncError={syncError}
        />
        <TodayExceptionAlerts
          alerts={todayAlerts}
          preview={preview}
          watching={snapshotMode === 'connected'}
          onAction={handleTodayAlert}
          onDismiss={(alert) => exceptionRules.dismissToday(alert.id)}
          onOpenRules={() => setRulesOpen(true)}
          syncing={syncState === 'loading' || Boolean(syncProgress && syncProgress !== 'Synced just now')}
          syncProgress={syncProgress}
        />
        {!preview && (
          <div className="mt-3">
            <TodayBreakEvenLine onOpenLedger={onOpenCostLedger} />
          </div>
        )}
      </div>

      <CityAlertStrip
        homeCity={ops.homeCity}
        onChangeCity={chooseHomeCity}
      />

      <LatestOwnerBriefCard
        onSeeAll={onSeeAllOwnerBrief}
        seeAllLabel={seeAllOwnerBriefLabel}
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)]">
        <section data-testid="command-net-profit">
          <p className={monumentType.label} style={{ color: monument.ink }}>
            {economics.headlineLabel}
          </p>
          <p
            className="mt-3 font-medium leading-none tracking-[-0.05em] tabular-nums text-[3.25rem] sm:text-[4.25rem]"
            style={{ color: amountColor }}
          >
            {formatOwnerDollars(economics.headline)}
          </p>
          <p className={`mt-3 ${monumentType.subline}`} style={{ color: modeled ? monument.projected : monument.inkMuted }} data-testid="command-net-source">
            {economics.sourceLabel}
          </p>
          <p className={`mt-2 max-w-xl ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
            {economics.rows.length > 1
              ? 'The large number is the average net per car today.'
              : 'One car. This is that car’s net for today.'}
            {economics.anyLiveGross
              ? ' Gross is live Tesla revenue. Costs are your assumptions.'
              : ' No live trips yet, so this number is only today’s modeled cost. It is not money lost on a trip.'}
          </p>

          <div className="mt-6 border-t pt-4" style={{ borderColor: monument.hairline }} data-testid="command-cost-math">
            <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>How today is calculated</p>
            <ul className="mt-3">
              {economics.breakdown.lines.map((line) => (
                <li key={line.key} className={`flex items-baseline justify-between gap-4 py-1.5 ${monumentType.monoSm}`}>
                  <span style={{ color: monument.inkMuted }}>
                    {line.label}
                    <span className="mt-0.5 block" style={{ color: monument.inkGhost }}>{line.detail}</span>
                  </span>
                  <span style={{ color: monument.ink }}>{formatOwnerDollars(line.amount)}</span>
                </li>
              ))}
              <li className={`flex items-baseline justify-between gap-4 border-t py-2 ${monumentType.monoSm}`} style={{ borderColor: monument.hairline }}>
                <span style={{ color: monument.ink }}>Modeled cost today</span>
                <span style={{ color: monument.projected }}>{formatOwnerDollars(economics.breakdown.dailyTotal)}</span>
              </li>
              <li className={`flex items-baseline justify-between gap-4 py-1.5 ${monumentType.monoSm}`}>
                <span style={{ color: monument.inkMuted }}>Verified gross</span>
                <span style={{ color: economics.anyLiveGross ? monument.ink : monument.inkMuted }}>
                  {economics.anyLiveGross ? formatOwnerDollars(economics.verifiedGrossTotal) : 'None yet'}
                </span>
              </li>
            </ul>
            <p className={`mt-3 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{economics.formula}</p>
            <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkGhost }}>
              These costs are yours to edit. They are not read from Tesla.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            <button type="button" onClick={() => setEditing((open) => !open)} className={monumentType.actionLink} style={{ color: monument.action }}>
              {editing ? 'Close costs' : 'Edit costs'}
            </button>
            <button type="button" onClick={exportPnl} className={monumentType.actionLink} style={{ color: monument.inkMuted }} data-testid="export-pnl">
              Export P&L
            </button>
            <button
              type="button"
              onClick={() => setCalculatorOpen((open) => !open)}
              className={monumentType.actionLink}
              style={{ color: monument.action }}
            >
              {calculatorOpen ? 'Hide calculator' : 'Profit calculator'}
            </button>
          </div>

          {editing && (
            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(event) => event.preventDefault()}>
              {COST_FIELDS.map((field) => (
                <label key={field.key} className="block">
                  <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>{field.label}</span>
                  <span className="mt-1 flex items-center gap-2 border-b py-1" style={{ borderColor: monument.hairline }}>
                    <input
                      type="number"
                      min="0"
                      step={field.step}
                      value={ops.costs[field.key]}
                      onChange={(event) => update({ costs: { [field.key]: event.target.value === '' ? 0 : Number(event.target.value) } })}
                      className={`w-full bg-transparent ${monumentType.mono}`}
                      style={{ color: monument.ink }}
                      aria-label={field.label}
                    />
                    <span className={monumentType.revealHint} style={{ color: monument.inkGhost }}>{field.suffix}</span>
                  </span>
                </label>
              ))}
            </form>
          )}

          {calculatorOpen && (
            <div className="mt-6 border-t pt-5" style={{ borderColor: monument.hairline }}>
              <UnitEconomicsCalculator
                value={ops.unitEconomics}
                onChange={(patch) => update({ unitEconomics: patch })}
              />
            </div>
          )}
        </section>

        <aside className="lg:sticky lg:top-6">
          <ExceptionQueue queue={queue} onAction={handleAction} />
          <button
            type="button"
            onClick={() => setCrewOpen((open) => !open)}
            className={`mt-5 ${monumentType.actionLink}`}
            style={{ color: monument.inkMuted }}
          >
            {crewOpen ? 'Hide crew handoff' : 'Crew handoff'}
          </button>
          {crewOpen && (
            <div className="mt-4">
              <CrewHandoff
                realFleet={realFleet}
                opsByVehicle={ops.vehicles}
                onChangeVehicle={(key, patch) => update({ vehicles: { [key]: patch } })}
                spots={ops.spots}
                mock={mock}
                preview={preview}
                rescueFocusKey={rescueFocusKey}
              />
            </div>
          )}
        </aside>
      </div>

      <MonumentActionFooter
        line={footer?.line}
        onDoIt={onDoIt}
        doItLabel={footer?.doItLabel}
        secondaryLabel={footer?.secondaryLabel}
        onSecondary={footer?.onSecondary || onViewVehicle}
        tertiaryLabel={footer?.tertiaryLabel}
        onTertiary={footer?.onTertiary}
      />

      <AlertRulesSheet
        open={rulesOpen}
        rules={exceptionRules.rules}
        deliveryPrefs={alertDelivery.prefs}
        signedInEmail={alertDelivery.signedInEmail}
        onClose={() => setRulesOpen(false)}
        onChangeThreshold={(batteryLowPercent) => exceptionRules.updateRules({ batteryLowPercent })}
        onChangeTirePsi={(tirePsiMin) => exceptionRules.updateRules({ tirePsiMin })}
        onChangeDelivery={alertDelivery.updatePrefs}
      />
    </div>
  );
}
