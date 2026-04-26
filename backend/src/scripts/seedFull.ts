/**
 * src/scripts/seedFull.ts
 * Full bulk seed: fetches popular + trending movies from TMDB and syncs them
 * with proper Genre entity linking.
 *
 * Usage:
 *   npx ts-node src/scripts/seedFull.ts          # default: 3 pages popular + 1 page trending
 *   TMDB_PAGES=5 npx ts-node src/scripts/seedFull.ts  # custom page count
 *
 * Prerequisites:
 *   1. npx ts-node src/scripts/seedGenres.ts   (seed genre table first)
 */
import 'reflect-metadata';
import 'dotenv/config';
import { initializeDatabase, AppDataSource } from '../database';
import { Movie } from '../entities/Movie';
import { Genre } from '../entities/Genre';
import axios from 'axios';
import pLimit from 'p-limit';

const TMDB_KEY = process.env.TMDB_API_KEY!;
const BASE_URL = 'https://api.themoviedb.org/3';
const PAGES = parseInt(process.env.TMDB_PAGES ?? '3', 10);
const CONCURRENCY = parseInt(process.env.TMDB_CONCURRENCY ?? '5', 10);

const limit = pLimit(CONCURRENCY);

async function fetchTMDB(endpoint: string): Promise<any[]> {
  if (!TMDB_KEY) throw new Error('TMDB_API_KEY not set');
  const res = await axios.get(`${BASE_URL}${endpoint}?api_key=${TMDB_KEY}`);
  return res.data.results ?? [];
}

async function getAllTMDBMovies(): Promise<any[]> {
  const pages = Math.max(1, Math.min(PAGES, 10)); // cap at 10 pages
  const popular = fetchTMDB(`/movie/popular`).then(r => r.slice(0, pages * 20));
  const trending = fetchTMDB(`/trending/movie/week`);
  const [pop, trend] = await Promise.all([popular, trending]);

  // Deduplicate by id
  const seen = new Set<number>();
  const unique: any[] = [];
  for (const m of [...pop, ...trend]) {
    if (!seen.has(m.id)) {
      seen.add(m.id);
      unique.push(m);
    }
  }
  return unique;
}

/** Fetch full details for a movie to get genres + runtime */
async function getMovieDetails(tmdbId: number): Promise<any> {
  const res = await axios.get(`${BASE_URL}/movie/${tmdbId}?api_key=${TMDB_KEY}`);
  return res.data;
}

/** Resolve Genre entities by TMDB genre id (creates if missing) */
async function resolveGenres(tmdbGenres: { id: number; name: string }[]): Promise<Genre[]> {
  if (!tmdbGenres) return [];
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

async function seed() {
  try {
    console.log('🚀 Starting Full TMDB Seed...');
    await initializeDatabase();

    if (!TMDB_KEY) {
      console.error('❌ TMDB_API_KEY not set in environment');
      process.exit(1);
    }

    const movieRepo = AppDataSource.getRepository(Movie);
    const movies = await getAllTMDBMovies();
    console.log(`📥 Fetched ${movies.length} unique movies from TMDB\n`);

    let synced = 0;
    let skipped = 0;

    for (const tm of movies) {
      try {
        const details = await getMovieDetails(tm.id);
        const genres = await resolveGenres(details.genres ?? []);

        const existing = await movieRepo.findOne({ where: { tmdb_id: tm.id } });
        if (existing) {
          skipped++;
          console.log(`  ⏩ [${tm.id}] ${tm.title} — already exists`);
          continue;
        }

        const movie = movieRepo.create({
          tmdb_id: tm.id,
          title: tm.title,
          description: tm.overview ?? null,
          poster_url: tm.poster_path
            ? `https://image.tmdb.org/t/p/w500${tm.poster_path}`
            : null,
          backdrop_path: details.backdrop_path
            ? `https://image.tmdb.org/t/p/w780${details.backdrop_path}`
            : null,
          release_year: tm.release_date
            ? new Date(tm.release_date).getFullYear()
            : null,
          rating: tm.vote_average ?? null,
          duration_min: details.runtime ?? null,
          language: tm.original_language ?? null,
          genres,
          is_published: true,
          is_active: true,
          video_url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        });

        await movieRepo.save(movie);
        synced++;
        console.log(`  ✅ [${tm.id}] ${tm.title} (${genres.map(g => g.name).join(', ')})`);
      } catch (err: any) {
        console.warn(`  ⚠️  [${tm.id}] ${tm.title} — ${err.message}`);
      }
    }

    console.log(`\n✨ Seed complete — ${synced} new movies synced, ${skipped} skipped`);
  } catch (err) {
    console.error('❌ Full seed failed:', err);
  } finally {
    process.exit(0);
  }
}

seed();
