import { Router, Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { cache } from '../cache';

const router = Router();
const ALLOWED_SORTS = new Set(['rating', 'year', 'title']);

const cacheMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  if (req.method !== 'GET') return next();
  
  const key = `cache:${req.originalUrl || req.url}`;
  try {
    const cached = await cache.get(key);
    if (cached) {
      return res.json(JSON.parse(cached));
    }
    
    const originalJson = res.json.bind(res);
    res.json = ((body: any) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cache.set(key, JSON.stringify(body)).catch((err: any) => {
          console.error('[Cache] Set Error:', err);
        });
      }
      return originalJson(body);
    }) as any;
    
    next();
  } catch (err) {
    console.error('[Cache] Get Error:', err);
    next();
  }
};

router.use(cacheMiddleware);

const parseIntQuery = (value: unknown, fallback: number, min?: number, max?: number) => {
  if (value === undefined) return fallback;
  const parsed = Number.parseInt(String(value), 10);
  if (Number.isNaN(parsed)) return null;
  if (min !== undefined && parsed < min) return null;
  if (max !== undefined && parsed > max) return null;
  return parsed;
};

const parseUuidParam = (value: string) => {
  return value.length > 0 && value.length <= 64 && /^[a-zA-Z0-9_-]+$/.test(value);
};

const getPagingAndFilters = (req: Request) => {
  const genre = parseIntQuery(req.query.genre, -1, 1);
  const year = parseIntQuery(req.query.year, -1, 1888, 3000);
  const limit = parseIntQuery(req.query.limit, 20, 1, 100);
  const offset = parseIntQuery(req.query.offset, 0, 0);
  const sortRaw = String(req.query.sort ?? 'rating');
  const sort = ALLOWED_SORTS.has(sortRaw) ? sortRaw : null;
  if (limit === null || offset === null || sort === null || genre === null || year === null) {
    return null;
  }
  return {
    genre: genre === -1 ? undefined : genre,
    year: year === -1 ? undefined : year,
    limit,
    offset,
    sort,
  };
};

// ==============================
// CACHED HELPERS
// ==============================

/** Wrap a route handler with TTL-based caching */
function withCache<T>(keyFn: (req: Request) => string, ttlSeconds: number, handler: () => Promise<T>) {
  return async (req: Request, res: Response) => {
    const key = keyFn(req);
    try {
      const cached = await cache.get(key);
      if (cached) return res.json(JSON.parse(cached));
    } catch { /* cache miss */ }

    const data = await handler();

    // Override res.json to inject cache.set on successful responses
    const originalJson = res.json.bind(res);
    res.json = ((body: any) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cache.set(key, JSON.stringify(body), ttlSeconds).catch(() => {});
      }
      return originalJson(body);
    }) as any;

    return originalJson(data);
  };
}

// ==============================
// GENRES
// ==============================
router.get('/genres', async (req: Request, res: Response) => {
  try {
    const result = await db.query('SELECT * FROM genres ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch genres' });
  }
});

// ==============================
// MOVIES — POPULAR & TRENDING (cached)
// ==============================

router.get('/movies/popular', async (req: Request, res: Response) => {
  const cacheKey = 'content:movies:popular';
  try {
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));
  } catch { /* miss */ }

  try {
    const result = await db.query(`
      SELECT m.*,
             COALESCE(json_agg(json_build_object('id', g.id, 'name', g.name)) FILTER (WHERE g.id IS NOT NULL), '[]') as genres
      FROM movies m
      LEFT JOIN movie_genres mg ON m.id = mg.movie_id
      LEFT JOIN genres g ON mg.genre_id = g.id
      WHERE m.is_published = true
      GROUP BY m.id
      ORDER BY m.rating DESC NULLS LAST
      LIMIT 20
    `);
    const data = result.rows;
    await cache.set(cacheKey, JSON.stringify(data), 3600).catch(() => {});
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch popular movies' });
  }
});

router.get('/series/popular', async (req: Request, res: Response) => {
  const cacheKey = 'content:series:popular';
  try {
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(JSON.parse(cached));
  } catch { /* miss */ }

  try {
    const result = await db.query(`
      SELECT s.*,
             COALESCE(json_agg(json_build_object('id', g.id, 'name', g.name)) FILTER (WHERE g.id IS NOT NULL), '[]') as genres
      FROM series s
      LEFT JOIN series_genres sg ON s.id = sg.series_id
      LEFT JOIN genres g ON sg.genre_id = g.id
      WHERE s.is_published = true
      GROUP BY s.id
      ORDER BY s.rating DESC NULLS LAST
      LIMIT 20
    `);
    const data = result.rows;
    await cache.set(cacheKey, JSON.stringify(data), 3600).catch(() => {});
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch popular series' });
  }
});

// ==============================
// MOVIES
// ==============================
router.get('/movies', async (req: Request, res: Response) => {
  const parsed = getPagingAndFilters(req);
  if (!parsed) {
    return res.status(400).json({ error: 'Invalid query parameters' });
  }
  const { genre, year, sort, limit, offset } = parsed;

  try {
    let query = `
      SELECT m.*,
             COALESCE(m.backdrop_path, 'https://image.tmdb.org/t/p/original/pB8BM79vS0v87u3p8eB6STI1fS.jpg') as backdrop_url,
             COALESCE(json_agg(json_build_object('id', g.id, 'name', g.name)) FILTER (WHERE g.id IS NOT NULL), '[]') as genres
      FROM movies m
      LEFT JOIN movie_genres mg ON m.id = mg.movie_id
      LEFT JOIN genres g ON mg.genre_id = g.id
      WHERE m.is_published = true
    `;
    const params: Array<string | number> = [];
    let paramIndex = 1;

    if (genre) {
      query += ` AND m.id IN (SELECT movie_id FROM movie_genres WHERE genre_id = $${paramIndex})`;
      params.push(genre);
      paramIndex++;
    }

    // Support text-based genre filter from GenreFilter pills
    const genreName = req.query.genre_name as string | undefined;
    if (genreName) {
      query += ` AND m.id IN (
        SELECT mg2.movie_id FROM movie_genres mg2
        JOIN genres g2 ON mg2.genre_id = g2.id
        WHERE LOWER(g2.name) LIKE LOWER($${paramIndex})
      )`;
      params.push(`%${genreName}%`);
      paramIndex++;
    }

    if (year) {
      query += ` AND m.release_year = $${paramIndex}`;
      params.push(year);
      paramIndex++;
    }

    query += ` GROUP BY m.id`;

    // Sorting
    if (sort === 'year') {
      query += ` ORDER BY m.release_year DESC`;
    } else if (sort === 'title') {
      query += ` ORDER BY m.title ASC`;
    } else {
      query += ` ORDER BY m.rating DESC`; // Default rating
    }

    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch movies' });
  }
});

router.get('/movies/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!parseUuidParam(id)) {
      return res.status(400).json({ error: 'Invalid movie id' });
    }
    const query = `
      SELECT m.*
      FROM movies m
      WHERE m.id = $1
    `;
    const result = await db.query(query, [id]);
    
    if (result.rowCount === 0) return res.status(404).json({ error: 'Movie not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch movie details' });
  }
});

// ==============================
// SERIES
// ==============================
router.get('/series', async (req: Request, res: Response) => {
  const parsed = getPagingAndFilters(req);
  if (!parsed) {
    return res.status(400).json({ error: 'Invalid query parameters' });
  }
  const { genre, year, sort, limit, offset } = parsed;

  try {
    let query = `
      SELECT s.*, 
             COALESCE(s.backdrop_path, 'https://image.tmdb.org/t/p/original/pB8BM79vS0v87u3p8eB6STI1fS.jpg') as backdrop_url,
             COALESCE(json_agg(json_build_object('id', g.id, 'name', g.name)) FILTER (WHERE g.id IS NOT NULL), '[]') as genres
      FROM series s
      LEFT JOIN series_genres sg ON s.id = sg.series_id
      LEFT JOIN genres g ON sg.genre_id = g.id
      WHERE s.is_published = true
    `;
    const params: Array<string | number> = [];
    let paramIndex = 1;

    if (genre) {
      query += ` AND s.id IN (SELECT series_id FROM series_genres WHERE genre_id = $${paramIndex})`;
      params.push(genre);
      paramIndex++;
    }

    // Support text-based genre filter from GenreFilter pills
    const genreName = req.query.genre_name as string | undefined;
    if (genreName) {
      query += ` AND s.id IN (
        SELECT sg2.series_id FROM series_genres sg2
        JOIN genres g2 ON sg2.genre_id = g2.id
        WHERE LOWER(g2.name) LIKE LOWER($${paramIndex})
      )`;
      params.push(`%${genreName}%`);
      paramIndex++;
    }

    if (year) {
      query += ` AND s.release_year = $${paramIndex}`;
      params.push(year);
      paramIndex++;
    }

    query += ` GROUP BY s.id`;

    // Sorting
    if (sort === 'year') {
      query += ` ORDER BY s.release_year DESC`;
    } else if (sort === 'title') {
      query += ` ORDER BY s.title ASC`;
    } else {
      query += ` ORDER BY s.rating DESC`; // Default
    }

    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch series' });
  }
});

router.get('/series/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!parseUuidParam(id)) {
      return res.status(400).json({ error: 'Invalid series id' });
    }
    const seriesQuery = `
      SELECT s.*, 
             COALESCE(json_agg(json_build_object('id', g.id, 'name', g.name)) FILTER (WHERE g.id IS NOT NULL), '[]') as genres
      FROM series s
      LEFT JOIN series_genres sg ON s.id = sg.series_id
      LEFT JOIN genres g ON sg.genre_id = g.id
      WHERE s.id = $1
      GROUP BY s.id
    `;
    const seriesRes = await db.query(seriesQuery, [id]);
    if (seriesRes.rowCount === 0) return res.status(404).json({ error: 'Series not found' });
    
    const series = seriesRes.rows[0];

    // Fetch seasons (graceful — table may be empty)
    try {
      const seasonsRes = await db.query(
        `SELECT id, season_number, title, episode_count 
         FROM seasons WHERE series_id = $1 ORDER BY season_number ASC`,
        [id]
      );
      series.seasons_list = seasonsRes.rows;
    } catch {
      series.seasons_list = [];
    }

    res.json(series);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch series details' });
  }
});

router.get('/series/:seriesId/seasons/:seasonId/episodes', async (req: Request, res: Response) => {
  try {
    const seasonId = String(req.params.seasonId);
    const seriesId = String(req.params.seriesId);
    if (!parseUuidParam(seriesId) || !parseUuidParam(seasonId)) {
      return res.status(400).json({ error: 'Invalid series or season id' });
    }
    const result = await db.query(
      `SELECT e.*
       FROM episodes e
       INNER JOIN seasons s ON s.id = e.season_id
       WHERE e.season_id = $1 AND s.series_id = $2 AND e.is_published = true
       ORDER BY e.episode_number ASC`,
      [seasonId, seriesId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch episodes' });
  }
});

// ==============================
// SEARCH
// ==============================
router.get('/search', async (req: Request, res: Response) => {
  const parsed = getPagingAndFilters(req);
  const query = req.query.query;

  if (!query || typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ error: 'Search query is required' });
  }
  if (!parsed) {
    return res.status(400).json({ error: 'Invalid query parameters' });
  }
  const { genre, year, limit, offset } = parsed;

  try {
    let moviesQuery = `
      SELECT 'movie' as type, id, title, description, release_year, rating, poster_url
      FROM movies
      WHERE is_published = true AND (title LIKE $1 OR description LIKE $1)
    `;
    let seriesQuery = `
      SELECT 'series' as type, id, title, description, release_year, rating, poster_url
      FROM series
      WHERE is_published = true AND (title LIKE $1 OR description LIKE $1)
    `;

    const params: Array<string | number> = [`%${query.trim()}%`];
    let paramIndex = 2;

    if (year) {
      moviesQuery += ` AND release_year = $${paramIndex}`;
      seriesQuery += ` AND release_year = $${paramIndex}`;
      params.push(year);
      paramIndex++;
    }

    if (genre) {
      moviesQuery += ` AND id IN (SELECT movie_id FROM movie_genres WHERE genre_id = $${paramIndex})`;
      seriesQuery += ` AND id IN (SELECT series_id FROM series_genres WHERE genre_id = $${paramIndex})`;
      params.push(genre);
      paramIndex++;
    }

    const fullQuery = `
      SELECT * FROM (
        ${moviesQuery}
        UNION ALL
        ${seriesQuery}
      ) combined
      ORDER BY rating DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    params.push(limit, offset);

    const result = await db.query(fullQuery, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to perform search' });
  }
});

export default router;
