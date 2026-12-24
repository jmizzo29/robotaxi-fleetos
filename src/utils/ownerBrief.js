export const OWNER_BRIEF_DISCLAIMER = 'Market news — not live Tesla telemetry';
export const OWNER_BRIEF_CATEGORIES = ['Zones', 'Contract', 'Delivery', 'Software', 'Regulatory', 'Hubs'];

function asText(value) {
  return String(value || '').trim();
}

export function normalizeOwnerBriefItem(item = {}) {
  const id = asText(item.id);
  const title = asText(item.title);
  const summary = asText(item.summary);
  if (!id || !title || !summary) return null;
  return {
    id,
    date: asText(item.date),
    city: asText(item.city) || 'National',
    category: asText(item.category) || 'Zones',
    title,
    summary,
    sourceLabel: asText(item.sourceLabel),
    sourceUrl: asText(item.sourceUrl),
  };
}

export function normalizeOwnerBrief(payload = {}) {
  const items = Array.isArray(payload.items)
    ? payload.items.map(normalizeOwnerBriefItem).filter(Boolean)
    : [];
  items.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return {
    updatedAt: asText(payload.updatedAt),
    updatedLabel: asText(payload.updatedLabel) || asText(payload.updatedAt),
    disclaimer: asText(payload.disclaimer) || OWNER_BRIEF_DISCLAIMER,
    items,
  };
}

export function ownerBriefDateLabel(iso) {
  if (!iso) return '';
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

const CITY_ORDER = ['National', 'Austin', 'Dallas', 'Miami', 'Orlando', 'Tampa', 'Phoenix', 'California', 'Texas'];

export function ownerBriefCities(items = []) {
  const present = [...new Set(items.map((item) => item.city).filter(Boolean))];
  return present.sort((a, b) => {
    const aIndex = CITY_ORDER.indexOf(a);
    const bIndex = CITY_ORDER.indexOf(b);
    if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });
}

export function filterOwnerBrief(items = [], { city = 'all', category = 'all' } = {}) {
  return items.filter((item) => {
    const cityOk = city === 'all' || item.city === city;
    const categoryOk = category === 'all' || item.category === category;
    return cityOk && categoryOk;
  });
}

export function latestOwnerBriefItems(items = [], limit = 3) {
  const count = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 3;
  return items.slice(0, count);
}
