// scripts/seedTvSeries.ts — Fetch TV shows from TMDB and seed local DB
import 'dotenv/config';
import { v4 as uuid } from 'uuid';
import { MovieDb } from 'moviedb-promise';
import { initializeDatabase, AppDataSource } from '../src/database';
import { Series } from '../src/entities/Series';
import { Season } from '../src/entities/Season';
import { Genre } from '../src/entities/Genre';

const TMDB_API_KEY = process.env.TMDB_API_KEY;
if (!TMDB_API_KEY) {
  console.error('❌ TMDB_API_KEY is not set in .env');
  process.exit(1);
}

const tmdb = new MovieDb(TMDB_API_KEY);
const IMG = 'https://image.tmdb.org/t/p';
const DELAY_MS = 250; // Rate-limit: 4 req/sec

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/** TMDB TV genre IDs to names (standard TMDB genre map) */
const TV_GENRES: Record<number, string> = {
  10759: 'Action & Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  10762: 'Kids',
  9648: 'Mystery',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
  37: 'Western',
  28: 'Action',
  12: 'Adventure',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
};

async function seedTvSeries() {
  await initializeDatabase();

  const seriesRepo = AppDataSource.getRepository(Series);
  const seasonRepo = AppDataSource.getRepository(Season);
  const genreRepo = AppDataSource.getRepository(Genre);

  // Ensure genre records exist
  for (const [idStr, name] of Object.entries(TV_GENRES)) {
    const gid = parseInt(idStr, 10);
    const exists = await genreRepo.findOneBy({ id: gid });
    if (!exists) {
      await genreRepo.save(genreRepo.create({ id: gid, name }));
      console.log(`  🏷️  Created genre: ${name} (${gid})`);
    }
  }

  // Fetch multiple pages of popular + top-rated
  const showIds = new Set<number>();
  const allShows: any[] = [];

  console.log('\n📡 Fetching popular TV shows from TMDB...');
  for (let page = 1; page <= 3; page++) {
    try {
      const result = await tmdb.tvPopular({ page });
      for (const s of result.results ?? []) {
        if (!showIds.has(s.id!)) {
          showIds.add(s.id!);
          allShows.push(s);
        }
      }
      await delay(DELAY_MS);
    } catch (err: any) {
      console.warn(`  ⚠️  popular page ${page} failed:`, err.message);
    }
  }

  console.log('📡 Fetching top-rated TV shows from TMDB...');
  for (let page = 1; page <= 3; page++) {
    try {
      const result = await tmdb.tvTopRated({ page });
      for (const s of result.results ?? []) {
        if (!showIds.has(s.id!)) {
          showIds.add(s.id!);
          allShows.push(s);
        }
      }
      await delay(DELAY_MS);
    } catch (err: any) {
      console.warn(`  ⚠️  top_rated page ${page} failed:`, err.message);
    }
  }

  console.log(`\n🎬 Found ${allShows.length} unique TV shows. Importing...\n`);

  let imported = 0;
  let skipped = 0;

  for (const show of allShows) {
    // Skip if already in DB
    const existing = await seriesRepo.findOneBy({ tmdb_id: show.id });
    if (existing) {
      skipped++;
      continue;
    }

    // Fetch full detail for season info
    let detail: any = null;
    try {
      detail = await tmdb.tvInfo({ id: show.id });
      await delay(DELAY_MS);
    } catch {
      // Use basic info if detail fails
    }

    const releaseYear = (detail?.first_air_date || show.first_air_date)
      ? parseInt((detail?.first_air_date || show.first_air_date).slice(0, 4), 10)
      : null;

    // Resolve genres
    const genreIds: number[] = detail?.genres?.map((g: any) => g.id) ?? show.genre_ids ?? [];
    const genres: Genre[] = [];
    for (const gid of genreIds) {
      const g = await genreRepo.findOneBy({ id: gid });
      if (g) genres.push(g);
    }

    const seriesId = uuid();
    const seriesEntity = seriesRepo.create({
      id: seriesId,
      tmdb_id: show.id,
      title: show.name || show.original_name || 'Untitled',
      description: show.overview || null,
      poster_url: show.poster_path ? `${IMG}/w780${show.poster_path}` : null,
      backdrop_path: show.backdrop_path ? `${IMG}/original${show.backdrop_path}` : null,
      language: show.original_language || 'en',
      release_year: releaseYear,
      rating: show.vote_average ?? null,
      status: detail?.status?.toLowerCase() ?? 'ongoing',
      seasons: detail?.number_of_seasons ?? null,
      is_published: true,
      genres,
    });

    await seriesRepo.save(seriesEntity);

    // Seed seasons from detail
    if (detail?.seasons) {
      for (const s of detail.seasons) {
        if (s.season_number === 0) continue; // Skip "Specials"
        await seasonRepo.save(seasonRepo.create({
          series_id: seriesId,
          season_number: s.season_number,
          name: s.name || `Season ${s.season_number}`,
          title: s.name || `Season ${s.season_number}`,
          overview: s.overview || null,
          poster_url: s.poster_path ? `${IMG}/w342${s.poster_path}` : null,
          air_date: s.air_date || null,
          episode_count: s.episode_count || 0,
        }));
      }
    }

    imported++;
    console.log(`  ✅ [${imported}] ${seriesEntity.title} (${releaseYear}) — ${detail?.number_of_seasons ?? '?'} seasons`);
  }

  console.log(`\n🏁 Done! Imported: ${imported}, Skipped (already exists): ${skipped}`);
  console.log(`📊 Total series in DB: ${await seriesRepo.count()}`);
  process.exit(0);
}

seedTvSeries().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
