import { monument, monumentType } from './monumentTokens';

function tileValueColor(value) {
  if (value === 'On') return monument.action;
  if (value === 'Off') return '#E06A56';
  if (value === 'Waiting' || value === 'Checking') return monument.projected;
  return monument.ink;
}

export default function IntegrationsMonumentPanel({ convoy, onSelectTile }) {
  if (!convoy) return null;

  const tiles = [
    { key: 'tesla', label: 'Tesla', value: convoy.tesla },
    { key: 'mapbox', label: 'Mapbox', value: convoy.mapbox },
    { key: 'ai', label: 'Analysis', value: convoy.ai },
    { key: 'memory', label: 'Memory', value: convoy.memory },
    { key: 'auth', label: 'Auth', value: convoy.auth },
    { key: 'signals', label: 'Signals', value: convoy.signals },
  ];

  return (
    <div className="w-full px-5 pb-3">
      <div className="grid grid-cols-3 gap-2">
        {tiles.map((tile) => (
          <button
            key={tile.key}
            type="button"
            onClick={() => onSelectTile?.(tile.key)}
            className="rounded-xl border px-1.5 py-3 text-center transition active:scale-[0.98]"
            style={{ borderColor: monument.hairline, backgroundColor: monument.surface }}
            data-testid={`integration-${tile.key}`}
          >
            <p className={`${monumentType.label} text-[9px]`} style={{ color: monument.inkGhost }}>{tile.label}</p>
            <p
              className={`mt-2 ${monumentType.revealHint}`}
              style={{ color: tileValueColor(tile.value || 'Unknown') }}
            >
              {tile.value || 'Unknown'}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
