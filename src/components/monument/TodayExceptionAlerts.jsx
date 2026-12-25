import { monument, monumentType } from './monumentTokens';

export default function TodayExceptionAlerts({
  alerts = [],
  preview = false,
  watching = true,
  onAction,
  onDismiss,
  onOpenRules,
  syncing = false,
  syncProgress = '',
}) {
  const syncBusy = Boolean(syncing || (syncProgress && syncProgress !== 'Synced just now'));
  const syncLabel = syncProgress || (syncing ? 'Syncing telemetry…' : null);
  const count = alerts.length;

  return (
    <section className="mt-4" data-testid="today-exception-alerts" aria-label="Exception alerts">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={monumentType.label} style={{ color: monument.ink }}>Exception alerts</p>
        <div className="flex flex-wrap items-center gap-3">
          {count === 0 && watching && !preview && (
            <span
              className={`rounded-full border px-2.5 py-1 ${monumentType.revealHint}`}
              style={{ borderColor: monument.hairline, color: monument.action }}
              data-testid="today-all-clear"
            >
              All clear — 0 exceptions
            </span>
          )}
          <button
            type="button"
            onClick={onOpenRules}
            className={monumentType.actionLink}
            style={{ color: monument.action }}
          >
            Alert rules
          </button>
        </div>
      </div>

      {preview ? (
        <p className={`mt-3 ${monumentType.sheetBody}`} style={{ color: monument.inkMuted }} data-testid="today-preview-alerts">
          Preview uses a sample car. Live exception alerts start after Tesla is connected.
        </p>
      ) : !watching ? (
        <p className={`mt-3 ${monumentType.sheetBody}`} style={{ color: monument.inkMuted }} data-testid="today-alerts-need-tesla">
          Exception alerts start after Tesla is connected. Rules can still be set now.
        </p>
      ) : count === 0 ? (
        <p className={`mt-3 ${monumentType.sheetBody}`} style={{ color: monument.inkMuted }}>
          Rules are watching battery, tires, cleaning, software, and sync freshness from the last Tesla reading.
        </p>
      ) : (
        <ul className="mt-2">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className="border-t py-3"
              style={{ borderColor: monument.hairline }}
              data-testid={`today-alert-${alert.kind}`}
            >
              <p className={monumentType.revealHint} style={{ color: alert.tone === 'notice' ? monument.inkMuted : monument.projected }}>{alert.vehicleName}</p>
              <p className="mt-1 text-[15px] leading-snug" style={{ color: monument.ink }}>{alert.title}</p>
              <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{alert.detail}</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                <button
                  type="button"
                  onClick={() => onAction?.(alert)}
                  disabled={alert.action === 'sync' && syncBusy}
                  className={monumentType.actionLink}
                  style={{ color: monument.action }}
                  data-testid={alert.action === 'sync' ? 'today-alert-sync-now' : undefined}
                >
                  {alert.action === 'sync' && syncLabel ? syncLabel : alert.actionLabel}
                </button>
                <button
                  type="button"
                  onClick={() => onDismiss?.(alert)}
                  className={monumentType.actionLink}
                  style={{ color: monument.inkMuted }}
                >
                  Dismiss for today
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
