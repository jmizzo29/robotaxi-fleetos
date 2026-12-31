import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import bundledFeed from '../data/ownerBriefFeed.json';
import {
  filterOwnerBrief,
  latestOwnerBriefItems,
  normalizeOwnerBrief,
  ownerBriefCities,
  ownerBriefDateLabel,
} from './ownerBrief';

describe('owner brief feed', () => {
  it('ships dated owner-impacting December 2026 items', () => {
    const feed = normalizeOwnerBrief(bundledFeed);
    expect(feed.disclaimer).toMatch(/not live tesla telemetry/i);
    expect(feed.updatedAt).toBe('2026-12-31T14:00:00.000Z');
    expect(feed.updatedLabel).toMatch(/dec 31, 2026/i);
    expect(feed.items.length).toBeGreaterThanOrEqual(12);
    expect(feed.items.every((item) => item.id && item.date && item.city && item.category && item.title && item.summary && item.sourceLabel && item.sourceUrl)).toBe(true);
    expect(feed.items.some((item) => /round rock service partially resumed/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => /personal use/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => /4\.64\.0/.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'California')).toBe(true);
    expect(feed.items.some((item) => /AQ26-002/.test(item.summary))).toBe(true);
    expect(feed.items.some((item) => item.city === 'Tampa' && item.category === 'Hubs' && /48-stall private Tesla Robotaxi hub/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'Tampa' && item.category === 'Hubs' && /5 sites \(up to 136 stalls\)/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'National' && item.category === 'Zones' && /17M autonomous miles/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'National' && item.category === 'Zones' && /18M autonomous miles/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'National' && item.category === 'Zones' && /19M autonomous miles/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'Japan' && item.category === 'Regulatory' && /steering wheel and pedal requirement/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'Texas' && item.category === 'Zones' && /2,100 Cybercabs/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'Austin' && item.category === 'Delivery' && /personally owned Cybercab completes autonomous delivery/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'Hamburg' && item.category === 'Regulatory' && /Hamburg Robotaxi trial talks/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'National' && item.category === 'Delivery' && /176 MPGe EPA rating/i.test(item.title))).toBe(true);
    expect(feed.items.some((item) => item.city === 'Dallas' && item.category === 'Hubs' && /Grand Prairie \(DFW\) site approved for Robotaxi cleaning and charging/i.test(item.title))).toBe(true);
    expect(feed.items.filter((item) => item.id === 'grand-prairie-robotaxi-depot-2026-12-30')).toHaveLength(1);
    expect(feed.items.filter((item) => item.id === 'robotaxi-20m-miles-2026-12-29')).toHaveLength(1);
    expect(feed.items.filter((item) => item.id === 'robotaxi-19m-miles-2026-12-27')).toHaveLength(1);
    expect(feed.items.filter((item) => item.id === 'japan-no-steering-wheel-rule-2026-12-27')).toHaveLength(1);
    expect(feed.items.filter((item) => item.id === 'robotaxi-18m-miles-2026-12-24')).toHaveLength(1);
    expect(feed.items.filter((item) => item.id === 'cybercab-epa-176-mpge-window-sticker-2026-12-24')).toHaveLength(1);
    expect(feed.items[0].id).toBe('grand-prairie-robotaxi-depot-2026-12-30');
    expect(feed.items[0].title).toBe("Tesla's Grand Prairie (DFW) site approved for Robotaxi cleaning and charging");
    expect(feed.items[1].id).toBe('robotaxi-20m-miles-2026-12-29');
    expect(feed.items[1].title).toBe('Tesla Robotaxi fleet passes 20M autonomous miles');
    expect(feed.items.filter((item) => item.id === 'first-cybercab-deliveries-2026-12-23')).toHaveLength(1);
  });

  it('keeps the public Owner Brief JSON identical to the bundled feed', () => {
    const publicFeed = JSON.parse(readFileSync('public/data/owner-brief.json', 'utf8'));
    expect(publicFeed).toEqual(bundledFeed);
  });

  it('filters by city and category without inventing items', () => {
    const feed = normalizeOwnerBrief(bundledFeed);
    expect(ownerBriefCities(feed.items)).toEqual(['National', 'Austin', 'Dallas', 'Miami', 'Orlando', 'Tampa', 'Phoenix', 'California', 'Texas', 'Hamburg', 'Japan', 'Round Rock']);
    expect(filterOwnerBrief(feed.items, { city: 'Austin' }).every((item) => item.city === 'Austin')).toBe(true);
    expect(filterOwnerBrief(feed.items, { category: 'Contract' })).toHaveLength(1);
    expect(ownerBriefDateLabel('2026-12-20')).toBe('Dec 20, 2026');
  });

  it('returns the newest brief items without inventing headlines', () => {
    const feed = normalizeOwnerBrief(bundledFeed);
    const latest = latestOwnerBriefItems(feed.items, 3);
    expect(latest).toHaveLength(3);
    expect(latest.map((item) => item.id)).toEqual(feed.items.slice(0, 3).map((item) => item.id));
    expect(latest[0].id).toBe('grand-prairie-robotaxi-depot-2026-12-30');
    expect(latest.every((item) => feed.items.some((source) => source.id === item.id && source.title === item.title && source.sourceUrl === item.sourceUrl))).toBe(true);
  });
});
