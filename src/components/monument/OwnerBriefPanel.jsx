import { useMemo, useState } from 'react';
import useOwnerBrief from '../../hooks/useOwnerBrief';
import {
  OWNER_BRIEF_CATEGORIES,
  filterOwnerBrief,
  ownerBriefCities,
  ownerBriefDateLabel,
} from '../../utils/ownerBrief';
import { monument, monumentType } from './monumentTokens';

const SCROLL_STRIP = 'flex min-w-0 flex-nowrap gap-2 overflow-x-auto overscroll-x-contain scrollbar-none';
const SCROLL_STRIP_STYLE = { WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' };

function FilterPills({ label, options, value, onChange, testId }) {
  return (
    <div
      className={SCROLL_STRIP}
      role="group"
      aria-label={label}
      data-testid={testId}
      style={SCROLL_STRIP_STYLE}
    >
      {options.map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={`shrink-0 rounded-full border px-3 py-1.5 ${monumentType.actionLink}`}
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
  const [city, setCity] = useState('all');
  const [category, setCategory] = useState('all');
  const cities = useMemo(() => ownerBriefCities(feed.items), [feed.items]);
  const items = useMemo(
    () => filterOwnerBrief(feed.items, { city, category }),
    [feed.items, city, category],
  );

  return (
    <section className="min-w-0 overflow-x-hidden" data-testid="owner-brief" aria-label="Owner Brief">
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <h2 className={monumentType.label} style={{ color: monument.ink }}>Owner Brief</h2>
          <p
            className="shrink-0 font-mono text-[10px] leading-snug tracking-tight tabular-nums"
            style={{ color: monument.inkGhost }}
            data-testid="owner-brief-updated"
          >
            Last updated {feed.updatedLabel || 'recently'}
          </p>
        </div>
        <p
          className="min-w-0 font-mono text-[10px] leading-snug tracking-tight tabular-nums sm:text-[11px]"
          style={{ color: monument.inkMuted }}
          data-testid="owner-brief-disclaimer"
        >
          {feed.disclaimer}
        </p>
      </div>

      <div className="mt-3 flex min-w-0 flex-col gap-2">
        <FilterPills
          label="Filter by city"
          testId="owner-brief-city-filters"
          value={city}
          onChange={setCity}
          options={[{ id: 'all', label: 'All cities' }, ...cities.map((name) => ({ id: name, label: name }))]}
        />
        <FilterPills
          label="Filter by category"
          testId="owner-brief-topic-filters"
          value={category}
          onChange={setCategory}
          options={[{ id: 'all', label: 'All topics' }, ...OWNER_BRIEF_CATEGORIES.map((name) => ({ id: name, label: name }))]}
        />
      </div>

      <ul className={`mt-2 ${compact ? 'max-h-[28rem] overflow-y-auto' : ''}`}>
        {items.map((item) => (
          <li key={item.id} className="border-t py-2.5" style={{ borderColor: monument.hairline }}>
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
