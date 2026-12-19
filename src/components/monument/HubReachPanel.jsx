import { useState } from 'react';
import { MARKET_CITIES, hubsForCity } from '../../data/robotaxiMarkets';
import { vehicleHubReach } from '../../utils/hubReach';
import { monument, monumentType } from './monumentTokens';

const KINDS = [
  { id: 'staging', label: 'Staging' },
  { id: 'charging', label: 'Charging' },
  { id: 'cleaning', label: 'Cleaning' },
];

export default function HubReachPanel({
  vehicles = [],
  homeCity = 'austin',
  spots = [],
  onAddSpot,
  onRemoveSpot,
  preview = false,
}) {
  const hubs = hubsForCity(homeCity, { allCities: homeCity === 'all' });
  const [name, setName] = useState('');
  const [kind, setKind] = useState('staging');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  const addSpot = (event) => {
    event.preventDefault();
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!name.trim() || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
    onAddSpot?.({
      id: `spot-${Date.now()}`,
      name: name.trim(),
      kind,
      cityId: homeCity === 'all' ? 'austin' : homeCity,
      latitude: lat,
      longitude: lng,
    });
    setName('');
    setLatitude('');
    setLongitude('');
  };

  return (
    <section data-testid="hub-reach-panel" aria-label="Hubs and staging spots">
      <p className={monumentType.label} style={{ color: monument.ink }}>Hubs and spots</p>
      <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
        Hub pins are published reference points. They are not live Tesla occupancy.
        {preview ? ' Sample cars on this map are preview data.' : ''}
      </p>

      <ul className="mt-3">
        {hubs.map((hub) => (
          <li key={hub.id} className="border-t py-3" style={{ borderColor: monument.hairline }}>
            <p className={monumentType.revealHint} style={{ color: monument.action }}>{hub.statusLabel}</p>
            <p className="mt-1 text-[15px]" style={{ color: monument.ink }}>{hub.name}</p>
            <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{hub.address}</p>
            <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkGhost }}>{hub.detail}</p>
          </li>
        ))}
      </ul>

      {vehicles.length > 0 && (
        <ul className="mt-2" data-testid="hub-reach-vehicles">
          {vehicles.map((vehicle) => {
            const reach = vehicleHubReach(vehicle, { hubs, spots });
            const label = vehicle.name || vehicle.display_name || 'Car';
            return (
              <li key={vehicle.id || vehicle.vin || label} className="border-t py-3" style={{ borderColor: monument.hairline }}>
                <p className="text-[15px]" style={{ color: monument.ink }}>{label}</p>
                <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
                  {reach.known
                    ? `${reach.milesLabel} to ${reach.name}. About ${reach.batteryNeeded}% battery to get there, modeled.`
                    : 'No GPS yet, so distance to a hub is unknown.'}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4">
        <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>Your cleaning, charging, or staging spots</p>
        {spots.length === 0 ? (
          <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>No owner spots yet.</p>
        ) : (
          <ul className="mt-2">
            {spots.map((spot) => (
              <li key={spot.id} className="flex items-start justify-between gap-3 border-t py-2" style={{ borderColor: monument.hairline }}>
                <div>
                  <p className="text-[15px]" style={{ color: monument.ink }}>{spot.name}</p>
                  <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
                    {spot.kind} · {spot.latitude.toFixed(4)}, {spot.longitude.toFixed(4)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveSpot?.(spot.id)}
                  className={monumentType.actionLink}
                  style={{ color: monument.inkMuted }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <form className="mt-3 grid gap-2" onSubmit={addSpot}>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Spot name"
            className={`border-b bg-transparent py-1 ${monumentType.monoSm}`}
            style={{ borderColor: monument.hairline, color: monument.ink }}
            aria-label="Spot name"
          />
          <div className="flex flex-wrap gap-3">
            {KINDS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setKind(item.id)}
                className={monumentType.actionLink}
                style={{ color: kind === item.id ? monument.action : monument.inkMuted }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.0001"
              value={latitude}
              onChange={(event) => setLatitude(event.target.value)}
              placeholder="Latitude"
              className={`border-b bg-transparent py-1 ${monumentType.monoSm}`}
              style={{ borderColor: monument.hairline, color: monument.ink }}
              aria-label="Spot latitude"
            />
            <input
              type="number"
              step="0.0001"
              value={longitude}
              onChange={(event) => setLongitude(event.target.value)}
              placeholder="Longitude"
              className={`border-b bg-transparent py-1 ${monumentType.monoSm}`}
              style={{ borderColor: monument.hairline, color: monument.ink }}
              aria-label="Spot longitude"
            />
          </div>
          <p className={monumentType.revealHint} style={{ color: monument.inkGhost }}>
            {MARKET_CITIES.find((city) => city.id === homeCity)?.name || 'Your city'} · saved on this device
          </p>
          <button type="submit" className={`text-left ${monumentType.actionLink}`} style={{ color: monument.action }}>
            Add spot
          </button>
        </form>
      </div>
    </section>
  );
}
