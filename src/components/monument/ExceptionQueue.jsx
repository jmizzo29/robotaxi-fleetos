import { monument, monumentType } from './monumentTokens';

export default function ExceptionQueue({
  queue,
  onAction,
  compact = false,
}) {
  const items = queue?.items || [];
  const count = items.length;

  return (
    <section data-testid="exception-queue" aria-label="Cars that need you">
      <div className="flex items-baseline justify-between gap-3">
        <p className={monumentType.label} style={{ color: monument.ink }}>Needs you</p>
        <p className={monumentType.revealHint} style={{ color: monument.inkMuted }}>
          {count === 0 ? 'All quiet' : `${count} open`}
          {queue?.vehicleCount ? ` · ${queue.quietCount} quiet` : ''}
        </p>
      </div>

      {count === 0 ? (
        <p className="mt-4 text-[15px] leading-snug" style={{ color: monument.inkMuted }} data-testid="exception-quiet">
          Nothing needs you right now. Healthy cars stay off this list.
        </p>
      ) : (
        <ul className={`mt-2 divide-y overflow-y-auto ${compact ? 'max-h-64' : 'max-h-[28rem]'}`} style={{ borderColor: monument.hairline }}>
          {items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 py-3" style={{ borderColor: monument.hairline }}>
              <div className="min-w-0">
                <p className={monumentType.revealHint} style={{ color: monument.projected }}>{item.kindLabel}</p>
                <p className="mt-1 text-[15px] leading-snug" style={{ color: monument.ink }}>{item.title}</p>
                <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{item.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => onAction?.(item)}
                className={`shrink-0 pt-1 ${monumentType.actionLink}`}
                style={{ color: monument.action }}
              >
                {item.actionLabel}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
