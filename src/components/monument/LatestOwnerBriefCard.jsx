import useOwnerBrief from '../../hooks/useOwnerBrief';
import { latestOwnerBriefItems, ownerBriefDateLabel } from '../../utils/ownerBrief';
import { monument, monumentType } from './monumentTokens';

export default function LatestOwnerBriefCard({
  onSeeAll,
  seeAllLabel = 'See all in Network →',
  limit = 3,
}) {
  const feed = useOwnerBrief();
  const items = latestOwnerBriefItems(feed.items, limit);
  const handleSeeAll = onSeeAll || (() => {
    window.location.hash = '#/network';
  });

  return (
    <section
      className="min-w-0 rounded-2xl border px-4 py-4"
      style={{ borderColor: monument.hairline, backgroundColor: monument.surface }}
      data-testid="latest-owner-brief"
      aria-label="Latest Owner Brief"
    >
      <p className={monumentType.label} style={{ color: monument.ink }}>Latest Owner Brief</p>
      <p className={`mt-2 ${monumentType.monoSm}`} style={{ color: monument.inkMuted }} data-testid="latest-owner-brief-disclaimer">
        {feed.disclaimer}
      </p>

      {items.length === 0 ? (
        <p className={`mt-3 ${monumentType.sheetBody}`} style={{ color: monument.inkMuted }}>
          No Owner Brief items are available yet.
        </p>
      ) : (
        <ul className="mt-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="border-t py-3"
              style={{ borderColor: monument.hairline }}
              data-testid={`latest-owner-brief-item-${item.id}`}
            >
              <p className={monumentType.revealHint} style={{ color: monument.action }}>
                {[ownerBriefDateLabel(item.date), item.city].filter(Boolean).join(' · ')}
              </p>
              <p className="mt-1 break-words text-[15px] leading-snug" style={{ color: monument.ink }}>{item.title}</p>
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
      )}

      <button
        type="button"
        onClick={handleSeeAll}
        className={`mt-2 ${monumentType.actionLink}`}
        style={{ color: monument.action }}
        data-testid="latest-owner-brief-see-all"
      >
        {seeAllLabel}
      </button>
    </section>
  );
}
