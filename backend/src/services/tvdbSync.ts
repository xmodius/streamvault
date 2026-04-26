import axios from 'axios';
import { randomUUID } from 'crypto';
import { AppDataSource } from '../database';
import { Series } from '../entities/Series';
import { Genre } from '../entities/Genre';

const TMDB_KEY = process.env.TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';

/** Map TMDB TV status to our status enum */
function mapStatus(tmdbStatus: string): string {
  const map: Record<string, string> = {
    'Returning Series': 'ongoing',
    'In Production': 'ongoing',
    'Planned': 'upcoming',
    'Pilot': 'upcoming',
    'Ended': 'completed',
    'Canceled': 'cancelled',
  };
  return map[tmdbStatus] ?? 'ongoing';
}

/** Resolve Genre entities by TMDB genre id (creates if missing) */
async function resolveGenres(tmdbGenres: { id: number; name: string }[]): Promise<Genre[]> {
  if (!tmdbGenres || tmdbGenres.length === 0) return [];
  const genreRepo = AppDataSource.getRepository(Genre);
  const resolved: Genre[] = [];
  for (const tg of tmdbGenres) {
    let genre = await genreRepo.findOne({ where: { id: tg.id } });
    if (!genre) {
      genre = genreRepo.create({ id: tg.id, name: tg.name });
      await genreRepo.save(genre);
    }
    resolved.push(genre);
  }
  return resolved;
}

/**
 * Sync a single TV series from TMDB by TMDB TV ID.
 */
export async function syncSeriesFromTMDB(tmdbId: number): Promise<Series> {
  if (!TMDB_KEY) throw new Error('TMDB_API_KEY is not configured');

  const response = await axios.get(`${BASE_URL}/tv/${tmdbId}?api_key=${TMDB_KEY}`);
  const tm = response.data;

  const repo = AppDataSource.getRepository(Series);
  let series = await repo.findOne({ where: { tmdb_id: tmdbId } });

  if (!series) {
    series = repo.create({ id: randomUUID(), tmdb_id: tmdbId });
  }

  series.title = tm.name;
  series.description = tm.overview ?? null;
  series.poster_url = tm.poster_path
    ? `https://image.tmdb.org/t/p/w780${tm.poster_path}`
    : null;
  series.backdrop_path = tm.backdrop_path
    ? `https://image.tmdb.org/t/p/original${tm.backdrop_path}`
    : null;
  series.release_year = tm.first_air_date
    ? new Date(tm.first_air_date).getFullYear()
    : null;
  series.rating = tm.vote_average ?? null;
  series.status = mapStatus(tm.status ?? '');
  series.language = tm.original_language ?? null;
  series.is_published = true;

  const genres = await resolveGenres(tm.genres ?? []);
  series.genres = genres;

  await repo.save(series);
  console.log(`[TMDB Sync] Series "${series.title}" (TMDB ${tmdbId}) synced.`);
  return series;
}

/**
 * Fetch popular TV shows from TMDB and sync each.
 */
export async function syncPopularTV(limit = 20): Promise<number> {
  if (!TMDB_KEY) throw new Error('TMDB_API_KEY is not configured');

  const response = await axios.get(
    `${BASE_URL}/tv/popular?api_key=${TMDB_KEY}&page=1`
  );
  const results: any[] = response.data.results ?? [];
  const toSync = results.slice(0, limit);
  let synced = 0;

  for (const item of toSync) {
    try {
      await syncSeriesFromTMDB(item.id);
      synced++;
    } catch (err: any) {
      console.warn(`[TMDB Sync] Failed to sync TV ${item.id}: ${err.message}`);
    }
  }

  return synced;
}

/**
 * Fetch trending TV shows from TMDB and sync each.
 */
export async function syncTrendingTV(limit = 20): Promise<number> {
  if (!TMDB_KEY) throw new Error('TMDB_API_KEY is not configured');

  const response = await axios.get(
    `${BASE_URL}/trending/tv/week?api_key=${TMDB_KEY}`
  );
  const results: any[] = response.data.results ?? [];
  const toSync = results.slice(0, limit);
  let synced = 0;

  for (const item of toSync) {
    try {
      await syncSeriesFromTMDB(item.id);
      synced++;
    } catch (err: any) {
      console.warn(`[TMDB Sync] Failed to sync trending TV ${item.id}: ${err.message}`);
    }
  }

  return synced;
}
