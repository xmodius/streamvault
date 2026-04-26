import { Router } from 'express';
import { fetchTrendingVideos, searchVideos, fetchVideoById } from '../services/youtube';
import { cache } from '../cache';

const router = Router();

// GET /api/social/trending?region=US&limit=20&categoryId=1
router.get('/trending', async (req: any, res: any) => {
  const { region = 'US', limit = '20', categoryId } = req.query;
  const cacheKey = `yt_trending_${region}_${limit}_${categoryId ?? 'all'}`;

  try {
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached as string));

    const videos = await fetchTrendingVideos(
      String(region),
      Math.min(parseInt(String(limit), 10), 50),
      categoryId ? String(categoryId) : undefined,
    );

    // Sort by viral score descending
    videos.sort((a, b) => b.viralScore - a.viralScore);

    await cache.set(cacheKey, JSON.stringify(videos), 900); // 15 min
    res.json(videos);
  } catch (err: any) {
    console.error('[Social/trending]', err.message);
    res.json([]); // degrade gracefully so frontend can fall back
  }
});

// GET /api/social/search?q=avengers&limit=10
router.get('/search', async (req: any, res: any) => {
  const { q, limit = '10' } = req.query;
  if (!q) return res.status(400).json({ error: 'q is required' });

  try {
    const videos = await searchVideos(String(q), parseInt(String(limit), 10));
    res.json(videos);
  } catch (err: any) {
    console.error('[Social/search]', err.message);
    res.json([]);
  }
});

// GET /api/social/video/:id
router.get('/video/:id', async (req: any, res: any) => {
  try {
    const video = await fetchVideoById(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    res.json(video);
  } catch (err: any) {
    console.error('[Social/video]', err.message);
    res.status(500).json({ error: 'Failed to fetch video details' });
  }
});

// GET /api/social/oembed?url=<youtube-url>
router.get('/oembed', async (req: any, res: any) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'url is required' });

  try {
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(String(url))}&format=json`,
    );
    if (!oembedRes.ok) return res.status(404).json({ error: 'oEmbed not available' });
    res.json(await oembedRes.json());
  } catch (err: any) {
    console.error('[Social/oembed]', err.message);
    res.status(500).json({ error: 'oEmbed fetch failed' });
  }
});

// POST /api/social/share — lightweight share-event tracking
router.post('/share', async (req: any, res: any) => {
  const { contentId, contentType, platform, contentTitle } = req.body ?? {};
  if (!contentId || !platform) {
    return res.status(400).json({ error: 'contentId and platform are required' });
  }

  // In a production setup you'd persist to DB; here we log + can extend easily
  console.log(
    `[Share] "${contentTitle ?? contentId}" (${contentType ?? 'unknown'}) → ${platform}`,
  );

  res.json({ success: true });
});

// GET /api/social/platforms — supported sharing targets
router.get('/platforms', (_req: any, res: any) => {
  res.json([
    { id: 'twitter',  name: 'X (Twitter)', color: '#000000' },
    { id: 'facebook', name: 'Facebook',    color: '#1877F2' },
    { id: 'whatsapp', name: 'WhatsApp',    color: '#25D366' },
    { id: 'telegram', name: 'Telegram',    color: '#2AABEE' },
    { id: 'reddit',   name: 'Reddit',      color: '#FF4500' },
    { id: 'linkedin', name: 'LinkedIn',    color: '#0A66C2' },
    { id: 'mastodon', name: 'Mastodon',    color: '#6364FF' },
    { id: 'email',    name: 'Email',       color: '#6B7280' },
    { id: 'copy',     name: 'Copy Link',   color: '#374151' },
  ]);
});

export default router;
