import { Router } from 'express';
import { authMiddleware, isAdmin as adminMiddleware } from '../middleware/admin';
import {
  createUploadUrl,
  getAsset,
  listAssets,
  deleteAsset,
  buildStreamUrl,
} from '../services/mux';
import { AppDataSource } from '../database';

const router = Router();

// ─── POST /api/mux/upload ─────────────────────────────────────────────────────
// Creates a Mux direct-upload URL. Admin only.
router.post('/upload', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  const { contentId, contentTitle, contentType = 'movie' } = req.body;
  if (!contentId || !contentTitle) {
    return res.status(400).json({ error: 'contentId and contentTitle are required' });
  }
  try {
    const result = await createUploadUrl(contentId, contentTitle);
    res.json(result);
  } catch (err: any) {
    console.error('[Mux/upload]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/mux/asset/link ─────────────────────────────────────────────────
// Link a Mux asset/playback ID to a content record in the DB. Admin only.
router.post('/asset/link', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  const { contentId, contentType, assetId, playbackId } = req.body;
  if (!contentId || !contentType || !playbackId) {
    return res.status(400).json({ error: 'contentId, contentType and playbackId are required' });
  }
  try {
    const repo = AppDataSource.getRepository(contentType === 'series' ? 'Series' : 'Movie');
    const record = await repo.findOne({ where: { id: contentId } });
    if (!record) return res.status(404).json({ error: 'Content not found' });

    (record as any).mux_asset_id = assetId ?? null;
    (record as any).mux_playback_id = playbackId;
    (record as any).stream_url = `https://stream.mux.com/${playbackId}.m3u8`;
    await repo.save(record);

    res.json({ success: true, streamUrl: (record as any).stream_url });
  } catch (err: any) {
    console.error('[Mux/asset/link]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/mux/playback/:contentId?type=movie|series ──────────────────────
// Returns the Mux HLS stream URL for a content item.
router.get('/playback/:contentId', async (req: any, res: any) => {
  const { contentId } = req.params;
  const { type = 'movie' } = req.query;
  try {
    const repo = AppDataSource.getRepository(type === 'series' ? 'Series' : 'Movie');
    const record = await repo.findOne({ where: { id: contentId } }) as any;
    if (!record) return res.status(404).json({ error: 'Content not found' });

    const playbackId = record.mux_playback_id ?? null;
    const streamUrl = buildStreamUrl(playbackId);

    if (!streamUrl) {
      return res.status(404).json({
        error: 'No Mux stream available for this content',
        hint: 'Upload a video via POST /api/mux/upload and then link it with POST /api/mux/asset/link',
      });
    }

    res.json({
      contentId,
      playbackId,
      streamUrl,
      thumbnailUrl: `https://image.mux.com/${playbackId}/thumbnail.jpg`,
    });
  } catch (err: any) {
    console.error('[Mux/playback]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/mux/asset/:assetId ─────────────────────────────────────────────
router.get('/asset/:assetId', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    const asset = await getAsset(req.params.assetId);
    res.json(asset);
  } catch (err: any) {
    console.error('[Mux/asset]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/mux/assets ─────────────────────────────────────────────────────
router.get('/assets', authMiddleware, adminMiddleware, async (_req: any, res: any) => {
  try {
    const assets = await listAssets(50);
    res.json(assets);
  } catch (err: any) {
    console.error('[Mux/assets]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE /api/mux/asset/:assetId ──────────────────────────────────────────
router.delete('/asset/:assetId', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    await deleteAsset(req.params.assetId);
    res.json({ success: true });
  } catch (err: any) {
    console.error('[Mux/delete]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/mux/webhook ────────────────────────────────────────────────────
// Mux fires this when a video finishes processing. No auth — Mux signs the payload.
router.post('/webhook', async (req: any, res: any) => {
  // Body arrives as raw Buffer when coming through express.raw()
  const raw = req.body instanceof Buffer ? req.body.toString('utf8') : JSON.stringify(req.body);
  let event: any;
  try { event = JSON.parse(raw); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }

  // Only handle the event we care about
  if (event?.type !== 'video.asset.ready') {
    return res.json({ received: true });
  }

  try {
    const asset = event.data;
    const assetId: string = asset.id;
    const playbackId: string | undefined = asset.playback_ids?.[0]?.id;
    const passthrough: string | undefined = asset.passthrough;

    if (!playbackId) {
      console.warn('[Mux/webhook] Asset ready but no playback_id', assetId);
      return res.json({ received: true });
    }

    const streamUrl = `https://stream.mux.com/${playbackId}.m3u8`;

    // Parse our content reference from passthrough
    let contentId: string | null = null;
    let contentType = 'movie';
    if (passthrough) {
      try {
        const meta = JSON.parse(passthrough);
        contentId = meta.contentId ?? null;
        contentType = meta.contentType ?? 'movie';
      } catch {
        // passthrough wasn't JSON — skip DB update
      }
    }

    if (contentId) {
      const repo = AppDataSource.getRepository(contentType === 'series' ? 'Series' : 'Movie');
      const record = await repo.findOne({ where: { id: contentId } });
      if (record) {
        (record as any).mux_asset_id = assetId;
        (record as any).mux_playback_id = playbackId;
        (record as any).stream_url = streamUrl;
        await repo.save(record);
        console.log(`[Mux/webhook] Linked asset ${assetId} → content ${contentId} (${streamUrl})`);
      }
    }

    res.json({ received: true, assetId, playbackId });
  } catch (err: any) {
    console.error('[Mux/webhook] Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
