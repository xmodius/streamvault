import { Router } from 'express';
import { getRecommendations } from '../services/recommendation';
import { authMiddleware } from '../middleware/admin';
import { db } from '../db';

const RECOMMENDATION_SERVICE = process.env.RECOMMENDATION_SERVICE_URL || 'http://localhost:8001';

const router = Router();

/**
 * Helper: fetch top-rated movies from local DB as fallback recommendations.
 * Returns an array of content IDs so the response shape matches the Python service.
 */
async function getLocalFallbackTrending(limit = 20): Promise<any[]> {
  try {
    const result = await db.query(
      `SELECT m.*, 
              COALESCE(m.backdrop_path, '') as backdrop_url,
              COALESCE(json_agg(json_build_object('id', g.id, 'name', g.name)) FILTER (WHERE g.id IS NOT NULL), '[]') as genres
       FROM movies m
       LEFT JOIN movie_genres mg ON m.id = mg.movie_id
       LEFT JOIN genres g ON mg.genre_id = g.id
       WHERE m.is_published = true
       GROUP BY m.id
       ORDER BY m.rating DESC NULLS LAST
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  } catch (err) {
    console.error('[Recommendations] Local fallback query failed:', err);
    return [];
  }
}

// Proxy: GET /trending → Python recommendation service (with local fallback)
router.get('/trending', async (req: any, res: any) => {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    
    const response = await fetch(`${RECOMMENDATION_SERVICE}/api/recommendations/trending`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    
    const data = await response.json() as { results: string[] };
    res.json(data.results);
  } catch (err) {
    console.warn('[Recommendations] Python service unavailable — using local fallback');
    const fallback = await getLocalFallbackTrending(20);
    res.json(fallback);
  }
});

// Proxy: GET /similar/:contentId → Python recommendation service (with fallback)
router.get('/similar/:contentId', async (req: any, res: any) => {
  try {
    const { contentId } = req.params;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    
    const response = await fetch(`${RECOMMENDATION_SERVICE}/api/recommendations/similar/${contentId}`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    
    const data = await response.json() as { results: string[] };
    res.json(data.results);
  } catch (err) {
    console.warn('[Recommendations] Similar proxy failed — using local fallback');
    const fallback = await getLocalFallbackTrending(10);
    res.json(fallback);
  }
});

// Existing: personalized recommendations (TypeORM-based, requires auth)
router.get('/', authMiddleware, async (req: any, res: any) => {
  try {
    const userId = res.locals.user.id;
    const recommendations = await getRecommendations(userId);
    res.json(recommendations);
  } catch (err) {
    console.warn('[Recommendations] Personalized engine failed — using local fallback');
    const fallback = await getLocalFallbackTrending(10);
    res.json(fallback);
  }
});

// Proxy: POST /personalized → Python recommendation service (with fallback)
router.post('/personalized', async (req: any, res: any) => {
  try {
    const { history_ids } = req.body;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    
    const response = await fetch(`${RECOMMENDATION_SERVICE}/api/recommendations/personalized`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ history_ids }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    
    const data = await response.json() as { results: string[] };
    res.json(data.results);
  } catch (err) {
    console.warn('[Recommendations] Personalized proxy failed — using local fallback');
    const fallback = await getLocalFallbackTrending(10);
    res.json(fallback);
  }
});

// Proxy: POST /viral-scores → Python recommendation service (with fallback)
router.post('/viral-scores', async (req: any, res: any) => {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    
    const response = await fetch(`${RECOMMENDATION_SERVICE}/api/recommendations/viral-scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.warn('[Recommendations] Viral-scores proxy failed — returning empty');
    res.json({ scores: [] });
  }
});

// Proxy: GET /genre-affinity/:genre → Python recommendation service (with fallback)
router.get('/genre-affinity/:genre', async (req: any, res: any) => {
  try {
    const { genre } = req.params;
    const { limit } = req.query;
    const url = `${RECOMMENDATION_SERVICE}/api/recommendations/genre-affinity/${encodeURIComponent(genre)}${limit ? `?limit=${limit}` : ''}`;
    
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.warn('[Recommendations] Genre-affinity proxy failed — using local fallback');
    const fallback = await getLocalFallbackTrending(10);
    res.json(fallback);
  }
});

export default router;
