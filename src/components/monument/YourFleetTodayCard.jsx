import { monument, monumentType } from './monumentTokens';

function Metric({ label, value }) {
  return (
    <div>
      <p className={monumentType.revealHint} style={{ color: monument.inkGhost }}>{label}</p>
      <p className={`mt-1 ${monumentType.mono}`} style={{ color: monument.ink }}>{value}</p>
    </div>
  );
}

export default function YourFleetTodayCard({
  mode = 'disconnected',
  snapshots = [],
  selectedKey = null,
  onSelectVehicle,
  onSync,
  onViewTelemetry,
  onConnect,
  syncing = false,
  syncProgress = '',
  syncError = '',
}) {
  const syncLabel = syncProgress || (syncing ? 'Syncing telemetry…' : 'Sync now');
  const syncBusy = Boolean(syncing || (syncProgress && syncProgress !== 'Synced just now'));
  const selected = snapshots.find((item) => item.key === selectedKey) || snapshots[0] || null;

  if (mode === 'disconnected' || mode === 'linked-empty') {
    const linkedEmpty = mode === 'linked-empty';
    return (
      <section
        className="rounded-2xl border px-4 py-4"
        style={{ borderColor: monument.hairline, backgroundColor: monument.surface }}
        data-testid="today-connect-tesla"
        aria-label={linkedEmpty ? 'Sync your Tesla' : 'Connect your Tesla'}
      >
        <p className={monumentType.label} style={{ color: monument.ink }}>
          {linkedEmpty ? 'Sync your Tesla' : 'Connect your Tesla'}
        </p>
        <p className={`mt-2 ${monumentType.sheetBody}`} style={{ color: monument.inkMuted }}>
          {linkedEmpty
            ? 'Tesla is linked, but no vehicle telemetry is loaded yet. Sync to show battery, charging, and location from your car.'
            : 'Connect Tesla to put your car first on Today. Until then this screen stays honest and does not show sample live telemetry.'}
        </p>
        <button
          type="button"
          onClick={linkedEmpty ? onSync : onConnect}
          disabled={linkedEmpty && syncBusy}
          className={`mt-4 ${monumentType.actionLink}`}
          style={{ color: monument.action }}
        >
          {linkedEmpty ? syncLabel : 'Connect Tesla'}
        </button>
      </section>
    );
  }

  if (!selected) return null;

  return (
    <section
      className="rounded-2xl border px-4 py-4"
      style={{ borderColor: monument.hairline, backgroundColor: monument.surface }}
      data-testid="your-fleet-today"
      aria-label="Your Fleet Today"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={monumentType.label} style={{ color: monument.ink }}>Your Fleet Today</p>
          <p className={`mt-2 ${monumentType.revealHint}`} style={{ color: selected.preview ? monument.projected : monument.inkMuted }}>
            {selected.sourceLabel}
          </p>
        </div>
        <p
          className="text-[2rem] font-medium leading-none tracking-[-0.04em] tabular-nums"
          style={{ color: selected.battery != null && selected.battery < 20 ? monument.projected : monument.ink }}
          data-testid="today-battery"
        >
          {selected.batteryLabel}
        </p>
      </div>

      {snapshots.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Choose vehicle" data-testid="today-vehicle-switcher">
          {snapshots.map((item) => {
            const active = item.key === selected.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectVehicle?.(item.key)}
                className={`rounded-full border px-3 py-1.5 ${monumentType.actionLink}`}
                style={{
                  borderColor: active ? monument.action : monument.hairline,
                  color: active ? monument.action : monument.inkMuted,
                }}
                aria-pressed={active}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      )}

      <h2 className="mt-3 text-[20px] font-medium tracking-[-0.02em]" style={{ color: monument.ink }} data-testid="today-vehicle-name">
        {selected.name}
      </h2>
      <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{selected.model}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className={`rounded-full border px-2.5 py-1 ${monumentType.revealHint}`} style={{ borderColor: monument.hairline, color: monument.ink }}>
          {selected.plugLabel}
        </span>
        <span className={`rounded-full border px-2.5 py-1 ${monumentType.revealHint}`} style={{ borderColor: monument.hairline, color: monument.ink }} data-testid="today-vehicle-state">
          {selected.presenceLabel}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Metric label="Location" value={selected.locationLabel} />
        <Metric label="Odometer" value={selected.odometerLabel} />
        <Metric label="Range" value={selected.rangeLabel} />
        <Metric label="Last synced" value={selected.lastSyncedLabel.replace(/^Last synced\s*/i, '') || '—'} />
      </div>

      <p className={`mt-3 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }} data-testid="today-honesty-note">
        {selected.honestyNote}
      </p>

      {syncError ? (
        <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.projected }} data-testid="today-sync-error">
          {syncError}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        <button
          type="button"
          onClick={onSync}
          disabled={syncBusy}
          className={monumentType.actionLink}
          style={{ color: monument.action }}
          data-testid="today-sync-now"
        >
          {syncLabel}
        </button>
        <button
          type="button"
          onClick={() => onViewTelemetry?.(selected.vehicle || selected)}
          className={monumentType.actionLink}
          style={{ color: monument.inkMuted }}
        >
          View telemetry
        </button>
      </div>
    </section>
  );
}
