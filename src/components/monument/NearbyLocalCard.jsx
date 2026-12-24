import { Zap } from 'lucide-react';
import { hubsForCity, marketPlaceName, serviceZoneForCity } from '../../data/robotaxiMarkets';
import { directionsUrl, stallCountLabel } from '../../utils/superchargers';
import { monument, monumentType } from './monumentTokens';

export default function NearbyLocalCard({
  townLabel = null,
  nearestMarketId = null,
  nearestMarketName = null,
  chargers = [],
  hubsOpen = false,
  onToggleHubs,
  onOpenFullMap,
  onFocusCharger,
  selectedMarketId = null,
  vehicles = [],
  chargersStatus = 'idle',
  locationSource = null,
}) {
  const marketId = selectedMarketId && selectedMarketId !== 'local' && selectedMarketId !== 'all'
    ? selectedMarketId
    : nearestMarketId;
  const marketName = marketId ? marketPlaceName(marketId) : nearestMarketName;
  const zone = marketId ? serviceZoneForCity(marketId) : null;
  const hubs = marketId ? hubsForCity(marketId) : [];
  const closest = chargers.slice(0, 5);

  return (
    <section
      className="mx-3 mb-2 overflow-hidden rounded-2xl border"
      style={{ borderColor: monument.hairline, backgroundColor: 'rgba(18,19,22,0.96)' }}
      data-testid="nearby-local-card"
      aria-label="Nearby and local"
    >
      <div className="flex items-start justify-between gap-3 px-3.5 pb-2 pt-3">
        <div className="min-w-0">
          <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Nearby & Local</p>
          <p
            className="mt-1 truncate text-[17px] font-medium tracking-[-0.02em]"
            style={{ color: monument.ink }}
            data-testid="map-actual-town"
          >
            {townLabel || 'Locating your town…'}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {marketName ? (
              <span
                className="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{ borderColor: monument.hairline, color: monument.action }}
                data-testid="map-nearest-market"
              >
                Nearest market · {marketName}
              </span>
            ) : null}
            {zone ? (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{ backgroundColor: 'rgba(94,212,200,0.14)', color: monument.ink }}
                data-testid="map-service-zone"
              >
                Service zone · {zone.label}
              </span>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenFullMap}
          className={`shrink-0 rounded-full border px-3 py-1.5 ${monumentType.actionLink}`}
          style={{ borderColor: monument.hairline, color: monument.action }}
          data-testid="map-full-map"
        >
          Full Map
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 px-3.5 pb-2">
        <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>
          {hubsOpen ? 'Robotaxi hubs & spots' : 'Closest Superchargers'}
        </p>
        <button
          type="button"
          onClick={onToggleHubs}
          className={monumentType.actionLink}
          style={{ color: monument.action }}
          data-testid="map-hubs-toggle"
        >
          {hubsOpen ? 'Superchargers' : 'Hubs & spots'}
        </button>
      </div>

      {hubsOpen ? (
        <ul className="max-h-40 overflow-y-auto px-3.5 pb-3" data-testid="map-hubs-list">
          {hubs.length === 0 ? (
            <li className={`py-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
              No verified Robotaxi hub pin for this market yet.
            </li>
          ) : hubs.map((hub) => (
            <li key={hub.id} className="border-t py-2" style={{ borderColor: monument.hairline }}>
              <p className="truncate text-[14px]" style={{ color: monument.ink }}>{hub.name}</p>
              <p className={`mt-0.5 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
                {hub.statusLabel} · public network info
              </p>
            </li>
          ))}
          <li className={`border-t py-2 ${monumentType.monoSm}`} style={{ borderColor: monument.hairline, color: monument.inkGhost }}>
            Hub pins are published reference points, not live Tesla occupancy.
          </li>
        </ul>
      ) : (
        <ul className="max-h-[11.75rem] overflow-y-auto px-2 pb-2" data-testid="map-supercharger-list">
          {closest.length === 0 ? (
            <li className={`px-1.5 py-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }} data-testid="map-supercharger-status">
              {chargersStatus === 'loading'
                ? 'Looking up nearby Superchargers…'
                : chargersStatus === 'error'
                  ? 'Could not load nearby Superchargers. Try again in a moment.'
                  : vehicles.length || ['ip', 'cached', 'home', 'phone', 'vehicle'].includes(locationSource)
                    ? 'No nearby Superchargers found.'
                    : 'Connect a car with GPS to list nearby Superchargers.'}
            </li>
          ) : closest.map((site) => {
            const stalls = stallCountLabel(site);
            const href = directionsUrl(site);
            return (
              <li key={site.id}>
                <div
                  className="flex items-center gap-2 rounded-xl px-1.5 py-1"
                  data-testid="map-supercharger-row"
                >
                  <button
                    type="button"
                    onClick={() => onFocusCharger?.(site)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: 'rgba(224,180,92,0.16)', color: '#E0B45C' }}
                    >
                      <Zap className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] leading-snug" style={{ color: monument.ink }}>{site.name}</span>
                      <span className={`block truncate ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
                        {site.milesLabel || '—'}
                        {stalls ? ` · ${stalls}` : ''}
                      </span>
                    </span>
                  </button>
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className={`shrink-0 ${monumentType.actionLink}`}
                      style={{ color: monument.action }}
                      data-testid="map-supercharger-directions"
                    >
                      Directions
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
