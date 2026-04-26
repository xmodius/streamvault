import { Router } from 'express';
import { isAdmin, authMiddleware } from '../../middleware/admin';
import { syncMovieFromTMDB } from '../../services/tmdbSync';

const router = Router();

// Apply auth and admin check to all routes in this router
router.use(authMiddleware);
router.use(isAdmin);

router.post('/import/:tmdbId', async (req: any, res: any) => {
  try {
    const tmdbId = Number(req.params.tmdbId);
    if (isNaN(tmdbId)) {
        return res.status(400).json({ error: 'Invalid TMDB ID' });
    }
    
    const movie = await syncMovieFromTMDB(tmdbId);
    res.json({ message: 'Successfully imported movie', movie });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Import failed' });
  }
});

export default router;
