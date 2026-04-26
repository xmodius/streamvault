// src/routes/tv.ts — TMDB TV proxy + local DB hybrid routes
import { Router, Request, Response } from 'express';
import { MovieDb } from 'moviedb-promise';
import { db } from '../db';
import { cache } from '../cache';

const router = Router();

const TMDB_API_KEY = process.env.TMDB_API_KEY;
if (!TMDB_API_KEY) {
  console.warn('[TV] TMDB_API_KEY not set — TV proxy routes will return 503');
}
const tmdb = TMDB_API_KEY ? new MovieDb(TMDB_API_KEY) : null;

const IMG_BASE = 'https://image.tmdb.org/t/p';

/** Helper: normalise a TMDB TV show result into our standard shape */
function normalizeShow(show: any) {
  return {
    tmdb_id: show.id,
    title: show.name || show.original_name,
    description: show.overview || null,
    poster_url: show.poster_path ? `${IMG_BASE}/w780${show.poster_path}` : null,
    backdrop_url: show.backdrop_path ? `${IMG_BASE}/original${show.backdrop_path}` : null,
    rating: show.vote_average ?? null,
    vote_count: show.vote_count ?? 0,
    release_year: show.first_air_date ? parseInt(show.first_air_date.slice(0, 4), 10) : null,
    genre_ids: show.genre_ids ?? [],
    popularity: show.popularity ?? 0,
    language: show.original_language ?? 'en',
  };
}

/** Cached helper */
async function cachedTmdb<T>(key: string, fetcher: () => Promise<T>, ttl = 3600): Promise<T> {
  try {
    const cached = await cache.get(key);
    if (cached) return JSON.parse(cached);
  } catch { /* miss */ }

  const data = await fetcher();
  await cache.set(key, JSON.stringify(data), ttl).catch(() => {});
  return data;
}

// ──────────────────────────────────────────
// GET /api/tv/trending — Trending TV today
// ──────────────────────────────────────────
router.get('/trending', async (_req: Request, res: Response) => {
  if (!tmdb) return res.status(503).json({ error: 'TMDB not configured' });

  try {
    const data = await cachedTmdb('tv:trending', async () => {
      const result = await tmdb.trending({ media_type: 'tv', time_window: 'day' });
      return (result.results ?? []).map(normalizeShow);
    });
    res.json(data);
  } catch (err: any) {
    console.error('[TV] trending error:', err.message);
    res.status(500).json({ error: 'Failed to fetch trending TV shows' });
  }
});

// ──────────────────────────────────────────
// GET /api/tv/popular — Popular TV shows
// ──────────────────────────────────────────
router.get('/popular', async (req: Request, res: Response) => {
  if (!tmdb) return res.status(503).json({ error: 'TMDB not configured' });

  const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10));
  try {
    const data = await cachedTmdb(`tv:popular:${page}`, async () => {
      const result = await tmdb.tvPopular({ page });
      return {
        results: (result.results ?? []).map(normalizeShow),
        total_pages: result.total_pages ?? 1,
        total_results: result.total_results ?? 0,
        page,
      };
    });
    res.json(data);
  } catch (err: any) {
    console.error('[TV] popular error:', err.message);
    res.status(500).json({ error: 'Failed to fetch popular TV shows' });
  }
});

// ──────────────────────────────────────────
// GET /api/tv/top_rated — Top-rated TV shows
// ──────────────────────────────────────────
router.get('/top_rated', async (req: Request, res: Response) => {
  if (!tmdb) return res.status(503).json({ error: 'TMDB not configured' });

  const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10));
  try {
    const data = await cachedTmdb(`tv:top_rated:${page}`, async () => {
      const result = await tmdb.tvTopRated({ page });
      return {
        results: (result.results ?? []).map(normalizeShow),
        total_pages: result.total_pages ?? 1,
        total_results: result.total_results ?? 0,
        page,
      };
    });
    res.json(data);
  } catch (err: any) {
    console.error('[TV] top_rated error:', err.message);
    res.status(500).json({ error: 'Failed to fetch top rated TV shows' });
  }
});

// ──────────────────────────────────────────
// GET /api/tv/airing_today — Airing today
// ──────────────────────────────────────────
router.get('/airing_today', async (req: Request, res: Response) => {
  if (!tmdb) return res.status(503).json({ error: 'TMDB not configured' });

  const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10));
  try {
    const data = await cachedTmdb(`tv:airing_today:${page}`, async () => {
      const result = await tmdb.tvAiringToday({ page });
      return {
        results: (result.results ?? []).map(normalizeShow),
        total_pages: result.total_pages ?? 1,
        total_results: result.total_results ?? 0,
        page,
      };
    });
    res.json(data);
  } catch (err: any) {
    console.error('[TV] airing_today error:', err.message);
    res.status(500).json({ error: 'Failed to fetch airing today TV shows' });
  }
});

// ──────────────────────────────────────────
// GET /api/tv/discover — Discover TV with filters
// ──────────────────────────────────────────
router.get('/discover', async (req: Request, res: Response) => {
  if (!tmdb) return res.status(503).json({ error: 'TMDB not configured' });

  const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10));
  const params: any = { page };

  if (req.query.with_genres) params.with_genres = String(req.query.with_genres);
  if (req.query.sort_by) params.sort_by = String(req.query.sort_by);
  if (req.query.first_air_date_year) params.first_air_date_year = parseInt(String(req.query.first_air_date_year), 10);
  if (req.query.vote_average_gte) params['vote_average.gte'] = parseFloat(String(req.query.vote_average_gte));
  if (req.query.with_networks) params.with_networks = String(req.query.with_networks);

  try {
    const cacheKey = `tv:discover:${JSON.stringify(params)}`;
    const data = await cachedTmdb(cacheKey, async () => {
      // moviedb-promise doesn't expose discoverTv directly, use raw fetch
      const url = new URL('https://api.themoviedb.org/3/discover/tv');
      url.searchParams.set('api_key', TMDB_API_KEY!);
      for (const [k, v] of Object.entries(params)) {
        url.searchParams.set(k, String(v));
      }
      const resp = await fetch(url.toString());
      if (!resp.ok) throw new Error(`TMDB ${resp.status}`);
      const result = await resp.json();
      return {
        results: (result.results ?? []).map(normalizeShow),
        total_pages: result.total_pages ?? 1,
        total_results: result.total_results ?? 0,
        page,
      };
    }, 1800);
    res.json(data);
  } catch (err: any) {
    console.error('[TV] discover error:', err.message);
    res.status(500).json({ error: 'Failed to discover TV shows' });
  }
});

// ──────────────────────────────────────────
// GET /api/tv/:id — Full series details
// Tries local DB first, falls back to TMDB
// ──────────────────────────────────────────
router.get('/:id', async (req: Request, res: Response) => {
  const tmdbId = parseInt(String(req.params.id), 10);
  if (isNaN(tmdbId)) return res.status(400).json({ error: 'Invalid TV show ID' });

  try {
    // Check local DB first (by tmdb_id)
    const localResult = await db.query(
      'SELECT * FROM series WHERE tmdb_id = $1',
      [tmdbId]
    );

    const data = await cachedTmdb(`tv:detail:${tmdbId}`, async () => {
      if (!tmdb) throw new Error('TMDB not configured');
      const info = await tmdb.tvInfo({ id: tmdbId, append_to_response: 'credits,videos,external_ids' });

      return {
        tmdb_id: info.id,
        title: info.name ?? info.original_name,
        description: info.overview ?? null,
        poster_url: info.poster_path ? `${IMG_BASE}/w780${info.poster_path}` : null,
        backdrop_url: info.backdrop_path ? `${IMG_BASE}/original${info.backdrop_path}` : null,
        rating: info.vote_average ?? null,
        vote_count: info.vote_count ?? 0,
        release_year: info.first_air_date ? parseInt(info.first_air_date.slice(0, 4), 10) : null,
        status: info.status ?? 'Unknown',
        number_of_seasons: info.number_of_seasons ?? 0,
        number_of_episodes: info.number_of_episodes ?? 0,
        genres: (info.genres ?? []).map((g: any) => ({ id: g.id, name: g.name })),
        networks: (info.networks ?? []).map((n: any) => ({
          id: n.id,
          name: n.name,
          logo_url: n.logo_path ? `${IMG_BASE}/w154${n.logo_path}` : null,
        })),
        seasons: (info.seasons ?? []).map((s: any) => ({
          season_number: s.season_number,
          name: s.name,
          overview: s.overview,
          poster_url: s.poster_path ? `${IMG_BASE}/w342${s.poster_path}` : null,
          air_date: s.air_date,
          episode_count: s.episode_count,
        })),
        cast: ((info as any).credits?.cast ?? []).slice(0, 15).map((c: any) => ({
          id: c.id,
          name: c.name,
          character: c.character,
          profile_url: c.profile_path ? `${IMG_BASE}/w185${c.profile_path}` : null,
        })),
        videos: ((info as any).videos?.results ?? [])
          .filter((v: any) => v.site === 'YouTube')
          .slice(0, 5)
          .map((v: any) => ({
            key: v.key,
            name: v.name,
            type: v.type,
          })),
        imdb_id: (info as any).external_ids?.imdb_id ?? null,
        // Merge local DB fields if we have them
        ...(localResult.rowCount > 0 ? {
          local_id: localResult.rows[0].id,
          stream_url: localResult.rows[0].stream_url,
          mux_playback_id: localResult.rows[0].mux_playback_id,
        } : {}),
      };
    }, 7200);

    res.json(data);
  } catch (err: any) {
    console.error('[TV] detail error:', err.message);
    res.status(500).json({ error: 'Failed to fetch TV show details' });
  }
});

// ──────────────────────────────────────────
// GET /api/tv/:id/season/:seasonNumber
// ──────────────────────────────────────────
router.get('/:id/season/:seasonNumber', async (req: Request, res: Response) => {
  const tvId = parseInt(String(req.params.id), 10);
  const seasonNumber = parseInt(String(req.params.seasonNumber), 10);
  if (isNaN(tvId) || isNaN(seasonNumber)) {
    return res.status(400).json({ error: 'Invalid TV show or season number' });
  }

  try {
    const data = await cachedTmdb(`tv:season:${tvId}:${seasonNumber}`, async () => {
      if (!tmdb) throw new Error('TMDB not configured');

      const url = `https://api.themoviedb.org/3/tv/${tvId}/season/${seasonNumber}?api_key=${TMDB_API_KEY}`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`TMDB ${resp.status}`);
      const season = await resp.json();

      return {
        season_number: season.season_number,
        name: season.name,
        overview: season.overview,
        poster_url: season.poster_path ? `${IMG_BASE}/w342${season.poster_path}` : null,
        air_date: season.air_date,
        episodes: (season.episodes ?? []).map((ep: any) => ({
          episode_number: ep.episode_number,
          name: ep.name,
          overview: ep.overview,
          still_url: ep.still_path ? `${IMG_BASE}/w500${ep.still_path}` : null,
          air_date: ep.air_date,
          runtime: ep.runtime,
          vote_average: ep.vote_average,
        })),
      };
    }, 7200);

    res.json(data);
  } catch (err: any) {
    console.error('[TV] season error:', err.message);
    res.status(500).json({ error: 'Failed to fetch season details' });
  }
});

export default router;
