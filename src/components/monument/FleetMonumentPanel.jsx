import { monument, monumentType } from './monumentTokens';

function tileValueColor(kind, value) {
  if (kind === 'down' && Number(value) > 0) return monument.projected;
  return monument.ink;
}

function restingCount(strip) {
  if (strip?.resting?.value != null) return Number(strip.resting.value) || 0;
  return (Number(strip?.asleep?.value) || 0) + (Number(strip?.parked?.value) || 0);
}

function attentionCount(strip) {
  if (strip?.down?.value != null) return Number(strip.down.value) || 0;
  return Number(strip?.service?.value) || 0;
}

export default function FleetMonumentPanel({ strip, onSelectStatus }) {
  if (!strip) return null;

  const downCount = attentionCount(strip);
  const asleepCount = restingCount(strip);
  const parkedOnly = downCount === 0
    && (Number(strip.parked?.value) || 0) > 0
    && (Number(strip.asleep?.value) || 0) === 0;

  const thirdTile = downCount > 0
    ? { key: 'down', label: 'Down', value: String(downCount) }
    : {
      key: parkedOnly ? 'parked' : 'asleep',
      label: parkedOnly ? 'Parked' : 'Asleep',
      value: String(asleepCount),
    };

  const tiles = [
    { key: 'active', label: 'Online', value: strip.active?.value ?? '0' },
    { key: 'charging', label: 'Charging', value: strip.charging?.value ?? '0' },
    thirdTile,
  ];

  return (
    <div className="w-full px-8 pb-4">
      <div className="grid grid-cols-3 gap-0 border-t border-white/[0.08]">
        {tiles.map((tile) => (
          <button
            key={tile.key}
            type="button"
            onClick={() => onSelectStatus?.(tile.key)}
            className="px-2 py-4 text-center transition active:opacity-70"
          >
            <p className={monumentType.label} style={{ color: monument.inkMuted }}>{tile.label}</p>
            <p
              className={`mt-2 ${monumentType.monumentSm}`}
              style={{ color: tileValueColor(tile.key, tile.value) }}
            >
              {tile.value}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
