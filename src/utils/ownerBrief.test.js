import { describe, expect, it } from 'vitest';
import bundledFeed from '../data/ownerBriefFeed.json';
import {
  filterOwnerBrief,
  normalizeOwnerBrief,
  ownerBriefCities,
  ownerBriefDateLabel,
} from './ownerBrief';

describe('owner brief feed', () => {
  it('ships dated owner-impacting December 2026 items', () => {
    const feed = normalizeOwnerBrief(bundledFeed);
    expect(feed.disclaimer).toMatch(/not live tesla telemetry/i);
    expect(feed.updatedLabel).toMatch(/dec 21, 2026/i);
    expect(feed.items.length).toBeGreaterThanOrEqual(10);
    expect(feed.items.every((item) => item.id && item.date && item.city && item.category && item.title && item.summary && item.sourceLabel && item.sourceUrl)).toBe(true);
    expect(feed.items.some((item) => /round rock service partially resumed/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => /personal use/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => /4\.64\.0/.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'California')).toBe(true);
    expect(feed.items.some((item) => /AQ26-002/.test(item.summary))).toBe(true);
  });

  it('filters by city and category without inventing items', () => {
    const feed = normalizeOwnerBrief(bundledFeed);
    expect(ownerBriefCities(feed.items)).toEqual(['National', 'Austin', 'Dallas', 'Miami', 'Orlando', 'Tampa', 'Phoenix', 'California']);
    expect(filterOwnerBrief(feed.items, { city: 'Austin' }).every((item) => item.city === 'Austin')).toBe(true);
    expect(filterOwnerBrief(feed.items, { category: 'Contract' })).toHaveLength(1);
    expect(ownerBriefDateLabel('2026-12-20')).toBe('Dec 20, 2026');
  });
});
