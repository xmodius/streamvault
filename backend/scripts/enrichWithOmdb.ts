import * as dotenv from 'dotenv';
import path from 'path';

// Load .env
dotenv.config({ path: path.join(__dirname, '../.env') });

import { AppDataSource, initializeDatabase } from '../src/database';
import { Movie } from '../src/entities/Movie';

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

async function main() {
  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey) {
    console.error('❌ OMDB_API_KEY is not set in backend/.env');
    process.exit(1);
  }

  try {
    await initializeDatabase();
    
    const movieRepo = AppDataSource.getRepository(Movie);
    
    // Find movies that don't have imdb_id or imdb_rating yet
    const movies = await movieRepo
      .createQueryBuilder('movie')
      .where('movie.imdb_id IS NULL')
      .orWhere('movie.imdb_rating IS NULL')
      .getMany();

    console.log(`Found ${movies.length} movies to enrich with OMDb data.`);

    let updatedCount = 0;

    for (const movie of movies) {
      console.log(`Fetching OMDb data for: "${movie.title}"...`);
      const searchUrl = `http://www.omdbapi.com/?apikey=${apiKey}&t=${encodeURIComponent(movie.title)}&y=${movie.release_year || ''}`;
      
      try {
        const response = await fetch(searchUrl);
        const data = await response.json();

        if (data.Response === 'True') {
          let updated = false;

          if (data.imdbID && movie.imdb_id !== data.imdbID) {
            movie.imdb_id = data.imdbID;
            updated = true;
          }

          if (data.imdbRating && data.imdbRating !== 'N/A') {
            const rating = parseFloat(data.imdbRating);
            if (!isNaN(rating)) {
              movie.imdb_rating = rating;
              updated = true;
            }
          }

          if (data.imdbVotes && data.imdbVotes !== 'N/A') {
            movie.imdb_votes = data.imdbVotes;
            updated = true;
          }

          if (updated) {
            await movieRepo.save(movie);
            console.log(`✅ Updated "${movie.title}" (IMDb: ${movie.imdb_rating}/10, Votes: ${movie.imdb_votes})`);
            updatedCount++;
          } else {
            console.log(`➖ No new IMDb data for "${movie.title}"`);
          }
        } else {
          console.log(`⚠️ OMDb Error for "${movie.title}": ${data.Error}`);
        }
      } catch (err) {
        console.error(`❌ Failed to fetch OMDb data for "${movie.title}":`, err);
      }

      // Respect rate limits (200ms delay)
      await delay(200);
    }

    console.log(`\n🎉 Enrichment complete! Updated ${updatedCount} movies.`);
  } catch (err) {
    console.error('Fatal error during enrichment:', err);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

main().catch(console.error);
