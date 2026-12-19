import { monument, monumentType } from './monumentTokens';

export default function RescueCard({ card, onCopy, copied = false }) {
  if (!card) return null;
  return (
    <section data-testid="rescue-card" aria-label="Stuck-car rescue card">
      <p className={monumentType.label} style={{ color: monument.ink }}>Stuck-car rescue</p>
      <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.projected }}>{card.source}</p>
      <p className="mt-3 text-[18px]" style={{ color: monument.ink }}>{card.name}</p>
      {card.city ? (
        <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{card.city}</p>
      ) : null}
      <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.ink }}>
        {card.status} · {card.battery == null ? 'Battery unknown' : `${card.battery}% battery`}
      </p>
      <p className={`mt-1 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{card.coordsLabel}</p>
      {card.mapUrl && (
        <a
          href={card.mapUrl}
          target="_blank"
          rel="noreferrer"
          className={`mt-2 inline-block ${monumentType.actionLink}`}
          style={{ color: monument.action }}
        >
          Open map
        </a>
      )}
      <p className={`mt-3 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>{card.loginNote}</p>
      <ol className="mt-3 list-decimal space-y-2 pl-5">
        {card.checklist.map((item) => (
          <li key={item} className="text-[14px] leading-snug" style={{ color: monument.ink }}>{item}</li>
        ))}
      </ol>
      {onCopy && (
        <button
          type="button"
          onClick={onCopy}
          className={`mt-4 ${monumentType.actionLink}`}
          style={{ color: monument.action }}
        >
          {copied ? 'Link copied' : 'Copy rescue link'}
        </button>
      )}
    </section>
  );
}
