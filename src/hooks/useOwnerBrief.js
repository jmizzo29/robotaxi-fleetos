import { useEffect, useState } from 'react';
import bundledFeed from '../data/ownerBriefFeed.json';
import { normalizeOwnerBrief } from '../utils/ownerBrief';

const BUNDLED_FEED = normalizeOwnerBrief(bundledFeed);
const FEED_URLS = ['/api/owner-brief', '/data/owner-brief.json'];

async function fetchOwnerBrief(signal) {
  for (const url of FEED_URLS) {
    try {
      const response = await fetch(url, { cache: 'no-store', signal });
      if (!response.ok) continue;
      const payload = normalizeOwnerBrief(await response.json());
      if (payload.items.length) return payload;
    } catch (error) {
      if (signal?.aborted) throw error;
    }
  }
  return null;
}

export default function useOwnerBrief() {
  const [feed, setFeed] = useState(BUNDLED_FEED);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    fetchOwnerBrief(controller.signal)
      .then((payload) => {
        if (!cancelled && payload) setFeed(payload);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  return feed;
}

export { BUNDLED_FEED };
