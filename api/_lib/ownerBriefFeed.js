import bundledFeed from '../../src/data/ownerBriefFeed.json' with { type: 'json' };

export function bundledOwnerBriefItems() {
  return Array.isArray(bundledFeed?.items) ? bundledFeed.items : [];
}

export { bundledFeed };
