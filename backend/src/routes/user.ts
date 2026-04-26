import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { AppDataSource } from '../database';
import { WatchHistory } from '../entities/WatchHistory';
import { User } from '../entities/User';
import { Movie } from '../entities/Movie';
import { db } from '../db';

const router = Router();

router.use(requireAuth as any);

// ──────────────────────────────────────────────
// GET /user/me  — profile bootstrap
// ──────────────────────────────────────────────
router.get('/me', async (req: any, res: any) => {
  const userId = res.locals.user?.id ?? res.locals.user?.userId;
  try {
    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      id: String(user.id),
      email: user.email,
      displayName: user.displayName || user.email.split('@')[0],
      avatarUrl: user.avatarUrl || null,
      subscriptionTier: user.subscriptionTier || 'free',
      isActive: user.isActive ?? true,
      createdAt: user.createdAt?.toISOString() ?? new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// ──────────────────────────────────────────────
// PUT /user/me  — update profile
// ──────────────────────────────────────────────
router.put('/me', async (req: any, res: any) => {
  const userId = res.locals.user?.id ?? res.locals.user?.userId;
  const { displayName, avatarUrl } = req.body;
  try {
    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (displayName !== undefined) user.displayName = displayName.trim();
    if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
    await userRepo.save(user);

    res.json({
      id: String(user.id),
      email: user.email,
      displayName: user.displayName || user.email.split('@')[0],
      avatarUrl: user.avatarUrl || null,
      subscriptionTier: user.subscriptionTier || 'free',
      isActive: user.isActive ?? true,
      createdAt: user.createdAt?.toISOString() ?? new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// ──────────────────────────────────────────────
// GET /user/lists — get user list by type
// ──────────────────────────────────────────────
router.get('/lists', async (req: any, res: any) => {
  const userId = res.locals.user?.id ?? res.locals.user?.userId;
  const listType = req.query.list_type as string;
  const validTypes = ['watchlist', 'favorites', 'completed'];
  if (!listType || !validTypes.includes(listType)) {
    return res.status(400).json({ error: 'list_type must be watchlist, favorites, or completed' });
  }
  try {
    const result = await db.query(
      `SELECT ul.*,
              COALESCE((SELECT title FROM movies WHERE id = ul.content_id),
                       (SELECT title FROM series WHERE id = ul.content_id)) as title,
              COALESCE((SELECT poster_url FROM movies WHERE id = ul.content_id),
                       (SELECT poster_url FROM series WHERE id = ul.content_id)) as poster_url
       FROM user_lists ul
       WHERE ul.user_id = $1 AND ul.list_type = $2
       ORDER BY ul.id DESC`,
      [userId, listType]
    );
    res.json(result.rows);
  } catch (err) {
    // user_lists table may not exist yet — return empty array gracefully
    console.error('[Lists] GET error:', err);
    res.json([]);
  }
});

// ──────────────────────────────────────────────
// POST /user/lists — add to list
// ──────────────────────────────────────────────
router.post('/lists', async (req: any, res: any) => {
  const userId = res.locals.user?.id ?? res.locals.user?.userId;
  const { content_id, content_type, list_type } = req.body;
  if (!content_id || !content_type || !list_type) {
    return res.status(400).json({ error: 'content_id, content_type, and list_type are required' });
  }
  try {
    const existing = await db.query(
      `SELECT id FROM user_lists WHERE user_id=$1 AND content_id=$2 AND list_type=$3`,
      [userId, content_id, list_type]
    );
    if (existing.rowCount && existing.rowCount > 0) {
      return res.json({ success: true, alreadyExists: true, item: existing.rows[0] });
    }
    const result = await db.query(
      `INSERT INTO user_lists (user_id, content_id, content_type, list_type)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [userId, content_id, content_type, list_type]
    );
    res.json({ success: true, item: result.rows[0] });
  } catch (err) {
    console.error('[Lists] POST error:', err);
    res.status(500).json({ error: 'Failed to add to list' });
  }
});

// ──────────────────────────────────────────────
// DELETE /user/lists — remove from list
// ──────────────────────────────────────────────
router.delete('/lists', async (req: any, res: any) => {
  const userId = res.locals.user?.id ?? res.locals.user?.userId;
  const { content_id, content_type, list_type } = req.body;
  try {
    const result = await db.query(
      `DELETE FROM user_lists WHERE user_id=$1 AND content_id=$2 AND list_type=$3`,
      [userId, content_id, list_type]
    );
    res.json({ success: true, removed: result.rowCount });
  } catch (err) {
    console.error('[Lists] DELETE error:', err);
    res.status(500).json({ error: 'Failed to remove from list' });
  }
});

// ──────────────────────────────────────────────
// POST /user/history — save watch progress
// ──────────────────────────────────────────────
router.post('/history', async (req: any, res: any) => {
  const userId = res.locals.user?.id ?? res.locals.user?.userId;
  const { content_id, content_type, progress } = req.body;
  if (!content_id || progress === undefined) {
    return res.status(400).json({ error: 'content_id and progress are required' });
  }
  try {
    const existing = await db.query(
      `SELECT id FROM watch_history WHERE user_id=$1 AND content_id=$2`,
      [userId, content_id]
    );
    if (existing.rowCount && existing.rowCount > 0) {
      const result = await db.query(
        `UPDATE watch_history SET progress=$1, watched_at=NOW(), content_type=$2
         WHERE user_id=$3 AND content_id=$4 RETURNING *`,
        [progress, content_type, userId, content_id]
      );
      return res.json(result.rows[0]);
    }
    const result = await db.query(
      `INSERT INTO watch_history (user_id, content_id, content_type, progress, watched_at)
       VALUES ($1, $2, $3, $4, NOW()) RETURNING *`,
      [userId, content_id, content_type, progress]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[History] POST error:', err);
    // Tables may not exist yet — return success silently so playback isn't blocked
    res.json({ success: true });
  }
});

// ──────────────────────────────────────────────
// GET /user/history — watch history
// ──────────────────────────────────────────────
router.get('/history', async (req: any, res: any) => {
  const userId = res.locals.user?.id ?? res.locals.user?.userId;
  try {
    const result = await db.query(
      `SELECT wh.*,
              COALESCE((SELECT title FROM movies WHERE id = wh.content_id),
                       (SELECT title FROM series WHERE id = wh.content_id)) as title,
              COALESCE((SELECT poster_url FROM movies WHERE id = wh.content_id),
                       (SELECT poster_url FROM series WHERE id = wh.content_id)) as poster_url
       FROM watch_history wh
       WHERE wh.user_id = $1
       ORDER BY wh.watched_at DESC`,
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('[History] GET error:', err);
    res.json([]);
  }
});

// Legacy route — keep for backward compat
router.post('/progress', async (req: any, res: any) => {
  const { movieId, progressSeconds } = req.body;
  const userId = res.locals.user?.id ?? res.locals.user?.userId;
  try {
    const historyRepo = AppDataSource.getRepository(WatchHistory);
    let history = await historyRepo.findOne({
      where: { user: { id: userId }, movie: { id: movieId } },
    });
    if (!history) {
      history = historyRepo.create({
        user: { id: userId } as User,
        movie: { id: movieId } as Movie,
      });
    }
    history.progressSeconds = progressSeconds;
    history.watchedAt = new Date();
    await historyRepo.save(history);
    res.json({ message: 'Progress saved' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save progress' });
  }
});

export default router;
