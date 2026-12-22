import { LocateFixed } from 'lucide-react';
import { MARKET_CITIES } from '../../data/robotaxiMarkets';
import { applyPhoneLocationHomeCity } from '../../services/homeCityDetect';
import { monument, monumentType } from './monumentTokens';

export default function HomeCitySelect({
  value,
  onChange,
  ariaLabel = 'Home city',
  testId = 'home-city-select',
  includeAll = true,
  showLocate = true,
}) {
  const locate = async () => {
    await applyPhoneLocationHomeCity();
  };

  return (
    <div className="flex items-center gap-2">
      <label className="relative inline-flex min-h-9 items-center">
        <span className="sr-only">{ariaLabel}</span>
        <select
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          className={`min-h-9 appearance-none rounded-full border bg-transparent py-1.5 pl-3 pr-8 ${monumentType.monoSm}`}
          style={{
            color: monument.ink,
            borderColor: monument.hairline,
            backgroundColor: 'rgba(18,19,22,0.92)',
          }}
          aria-label={ariaLabel}
          data-testid={testId}
        >
          {includeAll ? <option value="all">All cities</option> : null}
          {MARKET_CITIES.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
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
      {showLocate ? (
        <button
          type="button"
          onClick={locate}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border"
          style={{ borderColor: monument.hairline, color: monument.inkMuted }}
          aria-label="Use phone location"
          data-testid="home-city-locate"
        >
          <LocateFixed className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
