import {
  MARKET_CITIES,
  MARKET_NATIONAL_NOTES,
  bulletinsForCity,
  cityById,
  marketPlaceName,
  rolloutForCity,
} from '../../data/robotaxiMarkets';
import { monument, monumentType } from './monumentTokens';

function BulletinList({ items }) {
  return items.map((item) => (
    <li key={item.id} className="border-t py-3" style={{ borderColor: monument.hairline }}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className={monumentType.revealHint} style={{ color: item.tone === 'caution' ? monument.projected : monument.action }}>
          {marketPlaceName(item.cityId)} · {item.statusLabel}
        </p>
        <p className={monumentType.revealHint} style={{ color: monument.inkGhost }}>{item.dateLabel}</p>
      </div>
      <p className="mt-1 text-[15px] leading-snug" style={{ color: monument.ink }}>{item.title}</p>
      <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{item.detail}</p>
      <p className={`mt-1 ${monumentType.revealHint}`} style={{ color: monument.inkGhost }}>Source: {item.source}</p>
    </li>
  ));
}

export default function CityAlertStrip({
  homeCity = 'austin',
  onChangeCity,
  compact = false,
}) {
  const allCities = homeCity === 'all';
  const city = allCities ? null : cityById(homeCity);
  const bulletins = allCities
    ? bulletinsForCity(homeCity, { allCities: true })
    : [...bulletinsForCity(homeCity), ...MARKET_NATIONAL_NOTES];
  const rollout = allCities ? null : rolloutForCity(homeCity);

  return (
    <section data-testid="city-alert-strip" aria-label="City status and restrictions">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={monumentType.label} style={{ color: monument.ink }}>City status</p>
          <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
            Market notes, not live Tesla telemetry.
          </p>
        </div>
        <label className="flex items-center gap-2">
          <span className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Home city</span>
          <select
            value={homeCity}
            onChange={(event) => onChangeCity?.(event.target.value)}
            className={`bg-transparent ${monumentType.monoSm}`}
            style={{ color: monument.ink }}
            aria-label="Home city"
            data-testid="home-city-select"
          >
            <option value="all">All cities</option>
            {MARKET_CITIES.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
      </div>

      {rollout && (
        <p className="mt-3 text-[15px] leading-snug" style={{ color: monument.ink }}>
          {city.name}: {rollout.headline}
        </p>
      )}

      <ul className={`mt-3 ${compact ? 'max-h-56 overflow-y-auto' : ''}`}>
        <BulletinList items={bulletins} />
      </ul>
    </section>
  );
}
