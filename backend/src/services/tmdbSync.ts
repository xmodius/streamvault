import axios from 'axios';
import { randomUUID } from 'crypto';
import { AppDataSource } from '../database';
import { Movie } from '../entities/Movie';
import { Genre } from '../entities/Genre';

const TMDB_KEY = process.env.TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';

/** Map TMDB genre id → local Genre entity (creates if missing) */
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
 * Sync a single movie from TMDB by TMDB movie ID.
 * Creates or updates the Movie and its genre links.
 */
export async function syncMovieFromTMDB(tmdbId: number): Promise<Movie> {
  if (!TMDB_KEY) {
    throw new Error('TMDB_API_KEY is not configured');
  }

  const response = await axios.get(`${BASE_URL}/movie/${tmdbId}?api_key=${TMDB_KEY}`);
  const tm = response.data;

  const repo = AppDataSource.getRepository(Movie);
  let movie = await repo.findOne({ where: { tmdb_id: tmdbId } });

  if (!movie) {
    movie = repo.create({ id: randomUUID(), tmdb_id: tmdbId });
  }

  // Fix field mapping: TMDB → entity column names
  movie.title = tm.title;
  movie.description = tm.overview ?? null;
  movie.poster_url = tm.poster_path
    ? `https://image.tmdb.org/t/p/w780${tm.poster_path}`
    : null;
  movie.backdrop_path = tm.backdrop_path
    ? `https://image.tmdb.org/t/p/original${tm.backdrop_path}`
    : null;
  movie.release_year = tm.release_date
    ? new Date(tm.release_date).getFullYear()
    : null;
  movie.rating = tm.vote_average ?? undefined;
  movie.duration_min = tm.runtime ?? undefined;
  movie.language = tm.original_language ?? undefined;
  movie.is_active = true;
  movie.is_published = true;

  // Resolve genre entities and assign
  const genres = await resolveGenres(tm.genres ?? []);
  movie.genres = genres;

  await repo.save(movie);
  console.log(`[TMDB Sync] "${movie.title}" (TMDB ${tmdbId}) synced.`);
  return movie;
}

/**
 * Fetch a page of popular movies from TMDB and sync each one.
 * Returns the number of movies successfully synced.
 */
export async function syncPopularMovies(page = 1, limit = 20): Promise<number> {
  if (!TMDB_KEY) throw new Error('TMDB_API_KEY is not configured');

  const response = await axios.get(
    `${BASE_URL}/movie/popular?api_key=${TMDB_KEY}&page=${page}`
  );
  const results: any[] = response.data.results ?? [];
  const toSync = results.slice(0, limit);
  let synced = 0;

  for (const item of toSync) {
    try {
      await syncMovieFromTMDB(item.id);
      synced++;
    } catch (err: any) {
      console.warn(`[TMDB Sync] Failed to sync movie ${item.id}: ${err.message}`);
    }
  }

  return synced;
}

/**
 * Fetch a page of trending movies from TMDB and sync each one.
 */
export async function syncTrendingMovies(page = 1, limit = 20): Promise<number> {
  if (!TMDB_KEY) throw new Error('TMDB_API_KEY is not configured');

  const response = await axios.get(
    `${BASE_URL}/trending/movie/week?api_key=${TMDB_KEY}&page=${page}`
  );
  const results: any[] = response.data.results ?? [];
  const toSync = results.slice(0, limit);
  let synced = 0;

  for (const item of toSync) {
    try {
      await syncMovieFromTMDB(item.id);
      synced++;
    } catch (err: any) {
      console.warn(`[TMDB Sync] Failed to sync trending movie ${item.id}: ${err.message}`);
    }
  }

  return synced;
}
