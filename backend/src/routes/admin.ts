import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { db } from '../db';
import { requireAdmin } from '../middleware/adminAuth';
import { AuthRequest } from '../middleware/auth';
import { getTMDBDetails, getTMDBImageUrl, TMDBMovie, TMDBSeries } from '../services/tmdb';
import { getVidSrcMovieUrl, getVidSrcTvUrl } from '../services/vidsrc';
import { syncMovieFromTMDB, syncPopularMovies, syncTrendingMovies } from '../services/tmdbSync';
import { syncSeriesFromTMDB, syncPopularTV, syncTrendingTV } from '../services/tvdbSync';

const router = Router();

// All admin routes require admin authentication
router.use(requireAdmin as any);

// ──────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────

const parseListParams = (req: Request) => {
  // ra-data-simple-rest sends: _sort, _order, _start, _end, plus filter params
  const sort = (req.query._sort as string) || 'created_at';
  const order = ((req.query._order as string) || 'DESC').toUpperCase();
  const start = parseInt(req.query._start as string) || 0;
  const end = parseInt(req.query._end as string) || 25;
  const limit = end - start;
  return { sort, order: order === 'ASC' ? 'ASC' : 'DESC', start, limit };
};

const setContentRange = (res: Response, resource: string, start: number, count: number, total: number) => {
  res.set('Content-Range', `${resource} ${start}-${start + count - 1}/${total}`);
  res.set('X-Total-Count', String(total));
  res.set('Access-Control-Expose-Headers', 'Content-Range, X-Total-Count');
};

// ──────────────────────────────────────────────
// DASHBOARD STATS
// ──────────────────────────────────────────────

router.get('/stats', async (req: Request, res: Response) => {
  try {
    const [movies, series, users, genres, recentMovies, recentSeries] = await Promise.all([
      db.query('SELECT COUNT(*)::int as count FROM movies'),
      db.query('SELECT COUNT(*)::int as count FROM series'),
      db.query('SELECT COUNT(*)::int as count FROM users'),
      db.query('SELECT COUNT(*)::int as count FROM genres'),
      db.query('SELECT id, title, rating, is_published, created_at FROM movies ORDER BY created_at DESC LIMIT 5'),
      db.query('SELECT id, title, rating, is_published, created_at FROM series ORDER BY created_at DESC LIMIT 5'),
    ]);

    const publishedMovies = await db.query('SELECT COUNT(*)::int as count FROM movies WHERE is_published = true');
    const publishedSeries = await db.query('SELECT COUNT(*)::int as count FROM series WHERE is_published = true');

    res.json({
      movies: movies.rows[0].count,
      series: series.rows[0].count,
      users: users.rows[0].count,
      genres: genres.rows[0].count,
      publishedMovies: publishedMovies.rows[0].count,
      publishedSeries: publishedSeries.rows[0].count,
      draftMovies: movies.rows[0].count - publishedMovies.rows[0].count,
      draftSeries: series.rows[0].count - publishedSeries.rows[0].count,
      recentMovies: recentMovies.rows,
      recentSeries: recentSeries.rows,
    });
  } catch (err) {
    console.error('[Admin] Stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ──────────────────────────────────────────────
// MOVIES CRUD
// ──────────────────────────────────────────────

// Column whitelist for sorting
const MOVIE_SORT_COLS: Record<string, string> = {
  id: 'm.id', title: 'm.title', release_year: 'm.release_year',
  rating: 'm.rating', duration_min: 'm.duration_min',
  is_published: 'm.is_published', created_at: 'm.created_at', updated_at: 'm.updated_at',
};

router.get('/movies', async (req: Request, res: Response) => {
  try {
    const { sort, order, start, limit } = parseListParams(req);
    const sortCol = MOVIE_SORT_COLS[sort] || 'm.created_at';

    // Filters
    const filters: string[] = [];
    const params: any[] = [];
    let pi = 1;

    if (req.query.title) {
      filters.push(`m.title ILIKE $${pi}`);
      params.push(`%${req.query.title}%`);
      pi++;
    }
    if (req.query.is_published !== undefined) {
      filters.push(`m.is_published = $${pi}`);
      params.push(req.query.is_published === 'true');
      pi++;
    }
    if (req.query.genre_id) {
      filters.push(`m.id IN (SELECT movie_id FROM movie_genres WHERE genre_id = $${pi})`);
      params.push(parseInt(req.query.genre_id as string));
      pi++;
    }
    if (req.query.id) {
      // React Admin sends id filter as array for getMany
      const ids = Array.isArray(req.query.id) ? req.query.id : [req.query.id];
      filters.push(`m.id = ANY($${pi}::uuid[])`);
      params.push(ids);
      pi++;
    }

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';

    // Count
    const countResult = await db.query(`SELECT COUNT(*)::int as total FROM movies m ${whereClause}`, params);
    const total = countResult.rows[0].total;

    // Data
    const dataQuery = `
      SELECT m.*,
             COALESCE(json_agg(json_build_object('id', g.id, 'name', g.name)) FILTER (WHERE g.id IS NOT NULL), '[]') as genres,
             COALESCE(array_agg(g.id) FILTER (WHERE g.id IS NOT NULL), '{}') as genre_ids
      FROM movies m
      LEFT JOIN movie_genres mg ON m.id = mg.movie_id
      LEFT JOIN genres g ON mg.genre_id = g.id
      ${whereClause}
      GROUP BY m.id
      ORDER BY ${sortCol} ${order}
      LIMIT $${pi} OFFSET $${pi + 1}
    `;
    params.push(limit, start);
    const result = await db.query(dataQuery, params);

    setContentRange(res, 'movies', start, result.rowCount || 0, total);
    res.json(result.rows);
  } catch (err) {
    console.error('[Admin] List movies error:', err);
    res.status(500).json({ error: 'Failed to list movies' });
  }
});

router.get('/movies/:id', async (req: Request, res: Response) => {
  try {
    const result = await db.query(
      `SELECT m.*,
              COALESCE(json_agg(json_build_object('id', g.id, 'name', g.name)) FILTER (WHERE g.id IS NOT NULL), '[]') as genres,
              COALESCE(array_agg(g.id) FILTER (WHERE g.id IS NOT NULL), '{}') as genre_ids
       FROM movies m
       LEFT JOIN movie_genres mg ON m.id = mg.movie_id
       LEFT JOIN genres g ON mg.genre_id = g.id
       WHERE m.id = $1
       GROUP BY m.id`,
      [req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'Movie not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[Admin] Get movie error:', err);
    res.status(500).json({ error: 'Failed to get movie' });
  }
});

router.post('/movies', async (req: Request, res: Response) => {
  const { title, description, release_year, rating, duration_min, poster_url, video_url, trailer_url, language, is_published, genre_ids } = req.body;

  if (!title) return res.status(400).json({ error: 'Title is required' });

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `INSERT INTO movies (id, title, description, release_year, rating, duration_min, poster_url, video_url, trailer_url, language, is_published)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
      [randomUUID(), title, description || null, release_year || null, rating || null, duration_min || null,
       poster_url || null, video_url || null, trailer_url || null, language || null, is_published ?? false]
    );

    const movie = result.rows[0];

    // Link genres
    if (genre_ids && Array.isArray(genre_ids) && genre_ids.length > 0) {
      const genreValues = genre_ids.map((_: number, i: number) => `($1, $${i + 2})`).join(', ');
      await client.query(
        `INSERT INTO movie_genres (movie_id, genre_id) VALUES ${genreValues}`,
        [movie.id, ...genre_ids]
      );
    }

    await client.query('COMMIT');
    movie.genre_ids = genre_ids || [];
    res.status(201).json(movie);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Admin] Create movie error:', err);
    res.status(500).json({ error: 'Failed to create movie' });
  } finally {
    client.release();
  }
});

router.put('/movies/:id', async (req: Request, res: Response) => {
  const { title, description, release_year, rating, duration_min, poster_url, video_url, trailer_url, language, is_published, genre_ids } = req.body;

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `UPDATE movies SET title=$1, description=$2, release_year=$3, rating=$4, duration_min=$5,
       poster_url=$6, video_url=$7, trailer_url=$8, language=$9, is_published=$10
       WHERE id=$11 RETURNING *`,
      [title, description || null, release_year || null, rating || null, duration_min || null,
       poster_url || null, video_url || null, trailer_url || null, language || null, is_published ?? false, req.params.id]
    );

    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Movie not found' });
    }

    // Re-link genres
    await client.query('DELETE FROM movie_genres WHERE movie_id = $1', [req.params.id]);
    if (genre_ids && Array.isArray(genre_ids) && genre_ids.length > 0) {
      const genreValues = genre_ids.map((_: number, i: number) => `($1, $${i + 2})`).join(', ');
      await client.query(
        `INSERT INTO movie_genres (movie_id, genre_id) VALUES ${genreValues}`,
        [req.params.id, ...genre_ids]
      );
    }

    await client.query('COMMIT');
    const movie = result.rows[0];
    movie.genre_ids = genre_ids || [];
    res.json(movie);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Admin] Update movie error:', err);
    res.status(500).json({ error: 'Failed to update movie' });
  } finally {
    client.release();
  }
});

router.delete('/movies/:id', async (req: Request, res: Response) => {
  try {
    const result = await db.query('DELETE FROM movies WHERE id = $1 RETURNING *', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Movie not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[Admin] Delete movie error:', err);
    res.status(500).json({ error: 'Failed to delete movie' });
  }
});

// ──────────────────────────────────────────────
// SERIES CRUD
// ──────────────────────────────────────────────

const SERIES_SORT_COLS: Record<string, string> = {
  id: 's.id', title: 's.title', release_year: 's.release_year',
  rating: 's.rating', status: 's.status',
  is_published: 's.is_published', created_at: 's.created_at', updated_at: 's.updated_at',
};

router.get('/series', async (req: Request, res: Response) => {
  try {
    const { sort, order, start, limit } = parseListParams(req);
    const sortCol = SERIES_SORT_COLS[sort] || 's.created_at';

    const filters: string[] = [];
    const params: any[] = [];
    let pi = 1;

    if (req.query.title) {
      filters.push(`s.title ILIKE $${pi}`);
      params.push(`%${req.query.title}%`);
      pi++;
    }
    if (req.query.is_published !== undefined) {
      filters.push(`s.is_published = $${pi}`);
      params.push(req.query.is_published === 'true');
      pi++;
    }
    if (req.query.status) {
      filters.push(`s.status = $${pi}`);
      params.push(req.query.status);
      pi++;
    }
    if (req.query.id) {
      const ids = Array.isArray(req.query.id) ? req.query.id : [req.query.id];
      filters.push(`s.id = ANY($${pi}::uuid[])`);
      params.push(ids);
      pi++;
    }

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';

    const countResult = await db.query(`SELECT COUNT(*)::int as total FROM series s ${whereClause}`, params);
    const total = countResult.rows[0].total;

    const dataQuery = `
      SELECT s.*,
             COALESCE(json_agg(json_build_object('id', g.id, 'name', g.name)) FILTER (WHERE g.id IS NOT NULL), '[]') as genres,
             COALESCE(array_agg(g.id) FILTER (WHERE g.id IS NOT NULL), '{}') as genre_ids
      FROM series s
      LEFT JOIN series_genres sg ON s.id = sg.series_id
      LEFT JOIN genres g ON sg.genre_id = g.id
      ${whereClause}
      GROUP BY s.id
      ORDER BY ${sortCol} ${order}
      LIMIT $${pi} OFFSET $${pi + 1}
    `;
    params.push(limit, start);
    const result = await db.query(dataQuery, params);

    setContentRange(res, 'series', start, result.rowCount || 0, total);
    res.json(result.rows);
  } catch (err) {
    console.error('[Admin] List series error:', err);
    res.status(500).json({ error: 'Failed to list series' });
  }
});

router.get('/series/:id', async (req: Request, res: Response) => {
  try {
    const result = await db.query(
      `SELECT s.*,
              COALESCE(json_agg(json_build_object('id', g.id, 'name', g.name)) FILTER (WHERE g.id IS NOT NULL), '[]') as genres,
              COALESCE(array_agg(g.id) FILTER (WHERE g.id IS NOT NULL), '{}') as genre_ids
       FROM series s
       LEFT JOIN series_genres sg ON s.id = sg.series_id
       LEFT JOIN genres g ON sg.genre_id = g.id
       WHERE s.id = $1
       GROUP BY s.id`,
      [req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'Series not found' });

    // Also fetch seasons
    const seasons = await db.query(
      'SELECT * FROM seasons WHERE series_id = $1 ORDER BY season_number ASC',
      [req.params.id]
    );
    const row = result.rows[0];
    row.seasons_data = seasons.rows;
    res.json(row);
  } catch (err) {
    console.error('[Admin] Get series error:', err);
    res.status(500).json({ error: 'Failed to get series' });
  }
});

router.post('/series', async (req: Request, res: Response) => {
  const { title, description, release_year, rating, poster_url, status, is_published, genre_ids } = req.body;

  if (!title) return res.status(400).json({ error: 'Title is required' });

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `INSERT INTO series (id, title, description, release_year, rating, poster_url, status, is_published)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [randomUUID(), title, description || null, release_year || null, rating || null,
       poster_url || null, status || 'upcoming', is_published ?? false]
    );

    const series = result.rows[0];

    if (genre_ids && Array.isArray(genre_ids) && genre_ids.length > 0) {
      const genreValues = genre_ids.map((_: number, i: number) => `($1, $${i + 2})`).join(', ');
      await client.query(
        `INSERT INTO series_genres (series_id, genre_id) VALUES ${genreValues}`,
        [series.id, ...genre_ids]
      );
    }

    await client.query('COMMIT');
    series.genre_ids = genre_ids || [];
    res.status(201).json(series);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Admin] Create series error:', err);
    res.status(500).json({ error: 'Failed to create series' });
  } finally {
    client.release();
  }
});

router.put('/series/:id', async (req: Request, res: Response) => {
  const { title, description, release_year, rating, poster_url, status, is_published, genre_ids } = req.body;

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `UPDATE series SET title=$1, description=$2, release_year=$3, rating=$4,
       poster_url=$5, status=$6, is_published=$7
       WHERE id=$8 RETURNING *`,
      [title, description || null, release_year || null, rating || null,
       poster_url || null, status || 'upcoming', is_published ?? false, req.params.id]
    );

    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Series not found' });
    }

    await client.query('DELETE FROM series_genres WHERE series_id = $1', [req.params.id]);
    if (genre_ids && Array.isArray(genre_ids) && genre_ids.length > 0) {
      const genreValues = genre_ids.map((_: number, i: number) => `($1, $${i + 2})`).join(', ');
      await client.query(
        `INSERT INTO series_genres (series_id, genre_id) VALUES ${genreValues}`,
        [req.params.id, ...genre_ids]
      );
    }

    await client.query('COMMIT');
    const series = result.rows[0];
    series.genre_ids = genre_ids || [];
    res.json(series);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Admin] Update series error:', err);
    res.status(500).json({ error: 'Failed to update series' });
  } finally {
    client.release();
  }
});

router.delete('/series/:id', async (req: Request, res: Response) => {
  try {
    const result = await db.query('DELETE FROM series WHERE id = $1 RETURNING *', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Series not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[Admin] Delete series error:', err);
    res.status(500).json({ error: 'Failed to delete series' });
  }
});

// ──────────────────────────────────────────────
// GENRES CRUD
// ──────────────────────────────────────────────

router.get('/genres', async (req: Request, res: Response) => {
  try {
    const { sort, order, start, limit } = parseListParams(req);
    const sortCol = sort === 'name' ? 'g.name' : 'g.id';

    const filters: string[] = [];
    const params: any[] = [];
    let pi = 1;

    if (req.query.name) {
      filters.push(`g.name ILIKE $${pi}`);
      params.push(`%${req.query.name}%`);
      pi++;
    }
    if (req.query.id) {
      const ids = Array.isArray(req.query.id) ? req.query.id.map(Number) : [Number(req.query.id)];
      filters.push(`g.id = ANY($${pi}::int[])`);
      params.push(ids);
      pi++;
    }

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';

    const countResult = await db.query(`SELECT COUNT(*)::int as total FROM genres g ${whereClause}`, params);
    const total = countResult.rows[0].total;

    const dataQuery = `
      SELECT g.*,
             (SELECT COUNT(*)::int FROM movie_genres WHERE genre_id = g.id) as movie_count,
             (SELECT COUNT(*)::int FROM series_genres WHERE genre_id = g.id) as series_count
      FROM genres g
      ${whereClause}
      ORDER BY ${sortCol} ${order}
      LIMIT $${pi} OFFSET $${pi + 1}
    `;
    params.push(limit, start);
    const result = await db.query(dataQuery, params);

    setContentRange(res, 'genres', start, result.rowCount || 0, total);
    res.json(result.rows);
  } catch (err) {
    console.error('[Admin] List genres error:', err);
    res.status(500).json({ error: 'Failed to list genres' });
  }
});

router.get('/genres/:id', async (req: Request, res: Response) => {
  try {
    const result = await db.query(
      `SELECT g.*,
              (SELECT COUNT(*)::int FROM movie_genres WHERE genre_id = g.id) as movie_count,
              (SELECT COUNT(*)::int FROM series_genres WHERE genre_id = g.id) as series_count
       FROM genres g WHERE g.id = $1`,
      [req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'Genre not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[Admin] Get genre error:', err);
    res.status(500).json({ error: 'Failed to get genre' });
  }
});

router.post('/genres', async (req: Request, res: Response) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  try {
    const result = await db.query('INSERT INTO genres (name) VALUES ($1) RETURNING *', [name.trim()]);
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err.constraint === 'genres_name_unique') {
      return res.status(409).json({ error: 'Genre already exists' });
    }
    console.error('[Admin] Create genre error:', err);
    res.status(500).json({ error: 'Failed to create genre' });
  }
});

router.put('/genres/:id', async (req: Request, res: Response) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  try {
    const result = await db.query('UPDATE genres SET name = $1 WHERE id = $2 RETURNING *', [name.trim(), req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Genre not found' });
    res.json(result.rows[0]);
  } catch (err: any) {
    if (err.constraint === 'genres_name_unique') {
      return res.status(409).json({ error: 'Genre already exists' });
    }
    console.error('[Admin] Update genre error:', err);
    res.status(500).json({ error: 'Failed to update genre' });
  }
});

router.delete('/genres/:id', async (req: Request, res: Response) => {
  try {
    const result = await db.query('DELETE FROM genres WHERE id = $1 RETURNING *', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Genre not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[Admin] Delete genre error:', err);
    res.status(500).json({ error: 'Failed to delete genre' });
  }
});

// ──────────────────────────────────────────────
// USERS MANAGEMENT
// ──────────────────────────────────────────────

router.get('/users', async (req: Request, res: Response) => {
  try {
    const { sort, order, start, limit } = parseListParams(req);
    const allowedCols: Record<string, string> = {
      id: 'id', email: 'email', display_name: 'display_name',
      subscription_tier: 'subscription_tier', is_active: 'is_active',
      is_admin: 'is_admin', created_at: 'created_at',
    };
    const sortCol = allowedCols[sort] || 'created_at';

    const filters: string[] = [];
    const params: any[] = [];
    let pi = 1;

    if (req.query.email) {
      filters.push(`email ILIKE $${pi}`);
      params.push(`%${req.query.email}%`);
      pi++;
    }
    if (req.query.subscription_tier) {
      filters.push(`subscription_tier = $${pi}`);
      params.push(req.query.subscription_tier);
      pi++;
    }
    if (req.query.is_active !== undefined) {
      filters.push(`is_active = $${pi}`);
      params.push(req.query.is_active === 'true');
      pi++;
    }
    if (req.query.id) {
      const ids = Array.isArray(req.query.id) ? req.query.id : [req.query.id];
      filters.push(`id = ANY($${pi}::uuid[])`);
      params.push(ids);
      pi++;
    }

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';

    const countResult = await db.query(`SELECT COUNT(*)::int as total FROM users ${whereClause}`, params);
    const total = countResult.rows[0].total;

    params.push(limit, start);
    const result = await db.query(
      `SELECT id, email, display_name, avatar_url, subscription_tier, is_active, is_admin, email_verified, created_at, updated_at
       FROM users ${whereClause}
       ORDER BY ${sortCol} ${order}
       LIMIT $${pi} OFFSET $${pi + 1}`,
      params
    );

    setContentRange(res, 'users', start, result.rowCount || 0, total);
    res.json(result.rows);
  } catch (err) {
    console.error('[Admin] List users error:', err);
    res.status(500).json({ error: 'Failed to list users' });
  }
});

router.get('/users/:id', async (req: Request, res: Response) => {
  try {
    const result = await db.query(
      `SELECT id, email, display_name, avatar_url, subscription_tier, is_active, is_admin, email_verified, created_at, updated_at
       FROM users WHERE id = $1`,
      [req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'User not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[Admin] Get user error:', err);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

router.put('/users/:id', async (req: Request, res: Response) => {
  const { display_name, subscription_tier, is_active, is_admin } = req.body;

  try {
    const result = await db.query(
      `UPDATE users SET display_name=$1, subscription_tier=$2, is_active=$3, is_admin=$4
       WHERE id=$5
       RETURNING id, email, display_name, avatar_url, subscription_tier, is_active, is_admin, email_verified, created_at, updated_at`,
      [display_name || null, subscription_tier || 'free', is_active ?? true, is_admin ?? false, req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'User not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('[Admin] Update user error:', err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// ──────────────────────────────────────────────
// TMDB IMPORT
// ──────────────────────────────────────────────

router.post('/import/tmdb', async (req: Request, res: Response) => {
  const { tmdbId, type } = req.body; // type = 'movie' or 'tv'
  
  if (!tmdbId || !type) {
    return res.status(400).json({ error: 'tmdbId and type are required' });
  }

  const client = await db.getClient();
  try {
    const details = await getTMDBDetails(tmdbId, type);
    await client.query('BEGIN');

    // Make sure we have genres matching TMDB
    const genreIds: number[] = [];
    if (details.genres) {
      for (const g of details.genres) {
        // Find or create genre
        let genreRes = await client.query('SELECT id FROM genres WHERE name ILIKE $1', [g.name]);
        if (genreRes.rowCount === 0) {
          genreRes = await client.query('INSERT INTO genres (name) VALUES ($1) RETURNING id', [g.name]);
        }
        genreIds.push(genreRes.rows[0].id);
      }
    }

    const posterUrl = getTMDBImageUrl(details.poster_path, 'w500');
    // Also using backdrop as a custom field if needed, but for now we'll put it in description or ignore.

    if (type === 'movie') {
      const movieData = details as TMDBMovie;
      const releaseYear = movieData.release_date ? parseInt(movieData.release_date.substring(0, 4)) : null;
      const vidSrcUrl = getVidSrcMovieUrl(tmdbId);
      
      const insertMovie = await client.query(
        `INSERT INTO movies (id, title, description, release_year, rating, duration_min, poster_url, video_url, is_published)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
        [randomUUID(), movieData.title, movieData.overview, releaseYear, movieData.vote_average, movieData.runtime || 120, posterUrl, vidSrcUrl, true]
      );
      
      const movie = insertMovie.rows[0];
      
      // Link genres
      if (genreIds.length > 0) {
        const genreValues = genreIds.map((_, i) => `($1, $${i + 2})`).join(', ');
        await client.query(`INSERT INTO movie_genres (movie_id, genre_id) VALUES ${genreValues}`, [movie.id, ...genreIds]);
      }
      
      await client.query('COMMIT');
      res.status(201).json(movie);
    } else {
      const seriesData = details as TMDBSeries;
      const releaseYear = seriesData.first_air_date ? parseInt(seriesData.first_air_date.substring(0, 4)) : null;
      const status = seriesData.status?.toLowerCase() === 'ended' ? 'completed' : 'ongoing';
      
      const insertSeries = await client.query(
        `INSERT INTO series (id, title, description, release_year, rating, poster_url, status, is_published)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [randomUUID(), seriesData.name, seriesData.overview, releaseYear, seriesData.vote_average, posterUrl, status, true]
      );
      
      const series = insertSeries.rows[0];
      
      if (genreIds.length > 0) {
        const genreValues = genreIds.map((_, i) => `($1, $${i + 2})`).join(', ');
        await client.query(`INSERT INTO series_genres (series_id, genre_id) VALUES ${genreValues}`, [series.id, ...genreIds]);
      }
      
      await client.query('COMMIT');
      res.status(201).json(series);
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Admin] TMDB Import error:', err);
    res.status(500).json({ error: 'Failed to import from TMDB' });
  } finally {
    client.release();
  }
});

// ──────────────────────────────────────────────
// BULK TMDB IMPORT
// ──────────────────────────────────────────────

/**
 * POST /admin/import/bulk/popular
 * Body: { type: 'movie' | 'tv', pages?: number }
 * Fetches and syncs popular TMDB content in bulk.
 */
router.post('/import/bulk/popular', async (req: Request, res: Response) => {
  const { type = 'movie', pages = 1 } = req.body;
  if (!['movie', 'tv'].includes(type)) {
    return res.status(400).json({ error: 'type must be "movie" or "tv"' });
  }
  try {
    let synced = 0;
    if (type === 'movie') {
      for (let i = 1; i <= pages; i++) {
        synced += await syncPopularMovies(i, 20);
      }
    } else {
      synced += await syncPopularTV(20 * pages);
    }
    res.json({ message: `Bulk import complete`, type, synced });
  } catch (err: any) {
    console.error('[Admin] Bulk popular import error:', err);
    res.status(500).json({ error: err.message || 'Bulk import failed' });
  }
});

/**
 * POST /admin/import/bulk/trending
 * Body: { type: 'movie' | 'tv', pages?: number }
 * Fetches and syncs trending TMDB content in bulk.
 */
router.post('/import/bulk/trending', async (req: Request, res: Response) => {
  const { type = 'movie', pages = 1 } = req.body;
  if (!['movie', 'tv'].includes(type)) {
    return res.status(400).json({ error: 'type must be "movie" or "tv"' });
  }
  try {
    let synced = 0;
    if (type === 'movie') {
      for (let i = 1; i <= pages; i++) {
        synced += await syncTrendingMovies(i, 20);
      }
    } else {
      synced += await syncTrendingTV(20 * pages);
    }
    res.json({ message: `Trending import complete`, type, synced });
  } catch (err: any) {
    console.error('[Admin] Bulk trending import error:', err);
    res.status(500).json({ error: err.message || 'Bulk import failed' });
  }
});

/**
 * POST /admin/import/batch
 * Body: { items: Array<{ tmdbId: number, type: 'movie' | 'tv' }> }
 * Syncs a specific list of TMDB IDs.
 */
router.post('/import/batch', async (req: Request, res: Response) => {
  const { items } = req.body;
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'items array with { tmdbId, type } is required' });
  }

  const results: { tmdbId: number; type: string; success: boolean; title?: string; error?: string }[] = [];

  for (const item of items) {
    try {
      let title: string;
      if (item.type === 'movie') {
        const m = await syncMovieFromTMDB(item.tmdbId);
        title = m.title;
      } else if (item.type === 'tv') {
        const s = await syncSeriesFromTMDB(item.tmdbId);
        title = s.title;
      } else {
        results.push({ tmdbId: item.tmdbId, type: item.type, success: false, error: 'Invalid type' });
        continue;
      }
      results.push({ tmdbId: item.tmdbId, type: item.type, success: true, title });
    } catch (err: any) {
      results.push({ tmdbId: item.tmdbId, type: item.type, success: false, error: err.message });
    }
  }

  const succeeded = results.filter(r => r.success).length;
  res.json({ message: `Batch import done: ${succeeded}/${items.length} succeeded`, results });
});

// ──────────────────────────────────────────────
// NAS MANAGEMENT
// ──────────────────────────────────────────────

router.get('/nas/providers', async (req: Request, res: Response) => {
  try {
    const result = await db.query('SELECT * FROM storage_providers');
    res.json(result.rows);
  } catch (err) {
    console.error('[Admin] List NAS providers error:', err);
    res.status(500).json({ error: 'Failed to list NAS providers' });
  }
});

router.post('/nas/providers', async (req: Request, res: Response) => {
  const { name, type, ip_address, username, password } = req.body;
  try {
    const result = await db.query(
      `INSERT INTO storage_providers (id, name, type, ip_address, username, password)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [randomUUID(), name, type, ip_address, username, password]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('[Admin] Create NAS provider error:', err);
    res.status(500).json({ error: 'Failed to create NAS provider' });
  }
});

router.post('/nas/sync', async (req: Request, res: Response) => {
  const { path } = req.body;
  try {
    const { nasService } = require('../services/nas');
    const files = await nasService.scanDirectory(path || '/media/movies');
    await nasService.syncWithDatabase(files);
    res.json({ message: 'NAS sync started', files_count: files.length });
  } catch (err: any) {
    console.error('[Admin] NAS sync error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
