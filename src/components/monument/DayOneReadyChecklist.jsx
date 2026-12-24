import { useMemo, useState } from 'react';
import useDayOneReadiness from '../../hooks/useDayOneReadiness';
import useOwnerOps from '../../hooks/useOwnerOps';
import { requestOpenCostLedger } from '../../utils/costLedgerOpen';
import {
  DAY_ONE_HONESTY,
  DAY_ONE_PLANNING_LABEL,
  buildReadinessScore,
  dayOneChecklistItems,
  isDayOneItemReady,
  resolveReadinessPlace,
} from '../../utils/dayOneReadiness';
import { monument, monumentType } from './monumentTokens';

function StatusPill({ ready, auto }) {
  const label = ready ? 'Ready' : auto ? 'From costs' : 'Open';
  return (
    <span
      className={`shrink-0 rounded-full border px-2 py-0.5 ${monumentType.revealHint}`}
      style={{
        borderColor: ready ? monument.projected : monument.hairline,
        color: ready ? monument.projected : monument.inkGhost,
        backgroundColor: ready ? 'rgba(224,180,92,0.16)' : 'transparent',
      }}
    >
      {label}
    </span>
  );
}

export default function DayOneReadyChecklist({
  planning = false,
  onOpenCrew,
  onOpenCostLedger,
}) {
  const { ops } = useOwnerOps();
  const {
    checked,
    notes,
    costLedgerConfigured,
    toggleItem,
    saveNote,
  } = useDayOneReadiness();
  const place = resolveReadinessPlace(ops.homeCity);
  const items = useMemo(() => dayOneChecklistItems(ops.homeCity), [ops.homeCity]);
  const score = buildReadinessScore({ checked, costLedgerConfigured });
  const [expandedId, setExpandedId] = useState(null);

  const openCosts = () => {
    if (onOpenCostLedger) {
      onOpenCostLedger();
      return;
    }
    requestOpenCostLedger();
  };

  return (
    <section
      id="day-one-ready-checklist"
      className="min-w-0 overflow-x-hidden rounded-2xl border px-4 py-4"
      style={{ borderColor: monument.hairline, backgroundColor: monument.surface }}
      data-testid="day-one-ready-checklist"
      aria-label="Day 1 Ready Fleet Checklist"
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <p className={`min-w-0 ${monumentType.label}`} style={{ color: monument.ink }}>
          Day 1 Ready
        </p>
        <span
          className="shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-[0.04em]"
          style={{ borderColor: monument.projected, color: monument.projected }}
          data-testid="day-one-city-badge"
        >
          {place.badge}
        </span>
      </div>

      <p
        className={`mt-3 ${monumentType.mono}`}
        style={{ color: monument.ink }}
        data-testid="day-one-score"
      >
        {score.label}
      </p>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full"
        style={{ backgroundColor: 'rgba(224,180,92,0.16)' }}
        data-testid="day-one-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score.percent}
        aria-label="Day 1 readiness"
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${score.percent}%`, backgroundColor: monument.projected }}
        />
      </div>

      <p
        className={`mt-2 ${monumentType.monoSm}`}
        style={{ color: planning ? monument.projected : monument.inkMuted }}
        data-testid={planning ? 'day-one-planning-label' : 'day-one-honesty'}
      >
        {planning ? DAY_ONE_PLANNING_LABEL : DAY_ONE_HONESTY}
      </p>

      <ul className="mt-3" data-testid="day-one-item-list">
        {items.map((item) => {
          const ready = isDayOneItemReady(item.id, { checked, costLedgerConfigured });
          const expanded = expandedId === item.id;
          return (
            <li
              key={item.id}
              className="border-t"
              style={{ borderColor: monument.hairline }}
              data-testid={`day-one-item-${item.id}`}
            >
              <div className="flex min-w-0 items-center gap-2 py-2.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={ready}
                  aria-label={item.title}
                  disabled={item.auto}
                  onClick={() => {
                    if (!item.auto) toggleItem(item.id);
                  }}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded border"
                  style={{
                    borderColor: ready ? monument.projected : monument.hairline,
                    backgroundColor: ready ? monument.projected : 'transparent',
                    color: monument.canvas,
                  }}
                  data-testid={`day-one-check-${item.id}`}
                >
                  {ready ? '✓' : ''}
                </button>
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  aria-expanded={expanded}
                  aria-controls={`day-one-detail-${item.id}`}
                  onClick={() => setExpandedId((current) => (current === item.id ? null : item.id))}
                  data-testid={`day-one-expand-${item.id}`}
                >
                  <span
                    className={`min-w-0 flex-1 truncate text-[13px] leading-snug`}
                    style={{ color: monument.ink }}
                  >
                    {item.title}
                  </span>
                  <StatusPill ready={ready} auto={item.auto} />
                </button>
              </div>

              {expanded && (
                <div
                  id={`day-one-detail-${item.id}`}
                  className="pb-3 pl-7"
                  data-testid={`day-one-detail-${item.id}`}
                >
                  <p className="text-[13px] leading-relaxed" style={{ color: monument.inkMuted }}>
                    {item.guidance}
                  </p>
                  {item.id === 'crew' && onOpenCrew && (
                    <button
                      type="button"
                      onClick={onOpenCrew}
                      className={`mt-2 ${monumentType.actionLink}`}
                      style={{ color: monument.action }}
                      data-testid="day-one-open-crew"
                    >
                      Open Crew Handoff
                    </button>
                  )}
                  {item.id === 'costs' && (
                    <button
                      type="button"
                      onClick={openCosts}
                      className={`mt-2 ${monumentType.actionLink}`}
                      style={{ color: monument.action }}
                      data-testid="day-one-open-costs"
                    >
                      {costLedgerConfigured ? 'Review monthly costs' : 'Edit monthly costs'}
                    </button>
                  )}
                  <label className="mt-3 block min-w-0">
                    <span className={monumentType.revealHint} style={{ color: monument.inkGhost }}>
                      Personal note (optional)
                    </span>
                    <input
                      type="text"
                      maxLength={120}
                      value={notes[item.id] || ''}
                      onChange={(event) => saveNote(item.id, event.target.value)}
                      className={`mt-1 w-full min-w-0 bg-transparent ${monumentType.mono}`}
                      style={{ color: monument.ink, borderBottom: `1px solid ${monument.hairline}` }}
                      aria-label={`${item.title} note`}
                      data-testid={`day-one-note-${item.id}`}
                    />
                  </label>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
