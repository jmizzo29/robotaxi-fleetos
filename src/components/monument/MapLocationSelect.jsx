import { MARKET_CITIES } from '../../data/robotaxiMarkets';
import { monument, monumentType } from './monumentTokens';

export default function MapLocationSelect({
  value = 'local',
  townLabel = null,
  nearestMarketName = null,
  onChange,
  testId = 'map-location-select',
}) {
  return (
    <label className="relative inline-flex min-h-9 max-w-full items-center">
      <span className="sr-only">Map location</span>
      <select
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        className={`max-w-[11.5rem] appearance-none truncate rounded-full border bg-transparent py-1.5 pl-3 pr-8 ${monumentType.monoSm}`}
        style={{
          color: monument.ink,
          borderColor: monument.hairline,
          backgroundColor: 'rgba(18,19,22,0.92)',
        }}
        aria-label="Map location"
        data-testid={testId}
      >
        <option value="local">
          {townLabel ? `My Location · ${townLabel}` : 'My Location'}
        </option>
        {MARKET_CITIES.map((item) => (
          <option key={item.id} value={item.id}>
            {nearestMarketName && item.name === nearestMarketName
              ? `Nearest market · ${item.name}`
              : item.name}
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] leading-none"
        style={{ color: monument.ink }}
      >
        ▾
      </span>
    </label>
  );
}
