import { useMemo, useState } from 'react';
import useOwnerBrief from '../../hooks/useOwnerBrief';
import useOwnerOps from '../../hooks/useOwnerOps';
import { cityById } from '../../data/robotaxiMarkets';
import {
  OWNER_BRIEF_CATEGORIES,
  filterOwnerBrief,
  ownerBriefCities,
  ownerBriefDateLabel,
} from '../../utils/ownerBrief';
import { monument, monumentType } from './monumentTokens';

function FilterPills({ label, options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={`rounded-full border px-3 py-1.5 ${monumentType.actionLink}`}
            style={{
              borderColor: selected ? monument.action : monument.hairline,
              color: selected ? monument.action : monument.inkMuted,
            }}
            aria-pressed={selected}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default function OwnerBriefPanel({ compact = false }) {
  const feed = useOwnerBrief();
  const { ops } = useOwnerOps();
  const homeCityName = ops.homeCity === 'all' ? 'all' : cityById(ops.homeCity).name;
  const [cityOverride, setCityOverride] = useState(null);
  const [category, setCategory] = useState('all');
  const cities = useMemo(() => ownerBriefCities(feed.items), [feed.items]);
  const city = cityOverride ?? (homeCityName === 'all' || cities.includes(homeCityName) ? homeCityName : 'all');
  const items = useMemo(
    () => filterOwnerBrief(feed.items, { city, category }),
    [feed.items, city, category],
  );

  return (
    <section data-testid="owner-brief" aria-label="Owner Brief">
      <h2 className={monumentType.label} style={{ color: monument.ink }}>Owner Brief</h2>
      <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }} data-testid="owner-brief-disclaimer">
        {feed.disclaimer}
      </p>
      <p className={`mt-1 ${monumentType.revealHint}`} style={{ color: monument.inkGhost }} data-testid="owner-brief-updated">
        Last updated {feed.updatedLabel || 'recently'}
      </p>

      <div className="mt-4 flex flex-col gap-3">
        <FilterPills
          label="Filter by city"
          value={city}
          onChange={setCityOverride}
          options={[{ id: 'all', label: 'All cities' }, ...cities.map((name) => ({ id: name, label: name }))]}
        />
        <FilterPills
          label="Filter by category"
          value={category}
          onChange={setCategory}
          options={[{ id: 'all', label: 'All topics' }, ...OWNER_BRIEF_CATEGORIES.map((name) => ({ id: name, label: name }))]}
        />
      </div>

      <ul className={`mt-3 ${compact ? 'max-h-[28rem] overflow-y-auto' : ''}`}>
        {items.map((item) => (
          <li key={item.id} className="border-t py-3" style={{ borderColor: monument.hairline }}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className={monumentType.revealHint} style={{ color: monument.action }}>
                {item.city} · {item.category}
              </p>
              <p className={monumentType.revealHint} style={{ color: monument.inkGhost }}>{ownerBriefDateLabel(item.date)}</p>
            </div>
            <p className="mt-1 text-[15px] leading-snug" style={{ color: monument.ink }}>{item.title}</p>
            <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{item.summary}</p>
            {item.sourceUrl ? (
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className={`mt-1 inline-block ${monumentType.revealHint}`}
                style={{ color: monument.inkGhost }}
              >
                Source: {item.sourceLabel || item.sourceUrl}
              </a>
            ) : (
              <p className={`mt-1 ${monumentType.revealHint}`} style={{ color: monument.inkGhost }}>
                Source: {item.sourceLabel}
              </p>
            )}
          </li>
        ))}
      </ul>

      {items.length === 0 && (
        <p className={`mt-3 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
          No brief items match those filters.
        </p>
      )}
    </section>
  );
}
