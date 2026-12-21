import bundledFeed from '../src/data/ownerBriefFeed.json' with { type: 'json' };

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(bundledFeed);
}
