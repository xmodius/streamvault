import axios from 'axios';
import * as dotenv from 'dotenv';
import { initializeDatabase, AppDataSource } from '../database';
import { Movie } from '../entities/Movie';
import { Genre } from '../entities/Genre';
import crypto from 'crypto';

// Load environment variables
dotenv.config();

const TMDB_API_KEY = process.env.TMDB_API_KEY;

if (!TMDB_API_KEY) {
  console.error("❌ TMDB_API_KEY is missing from .env");
  process.exit(1);
}

// Map from TASK 4 requirements
const TMDB_GENRES: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Science Fiction",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western"
};

async function runBulkImport() {
  await initializeDatabase();
  const movieRepo = AppDataSource.getRepository(Movie);
  const genreRepo = AppDataSource.getRepository(Genre);

  let importedCount = 0;

  for (let page = 1; page <= 5; page++) {
    try {
      console.log(`Fetching page ${page}...`);
      const response = await axios.get(`https://api.themoviedb.org/3/movie/popular`, {
        params: {
          api_key: TMDB_API_KEY,
          page: page
        }
      });

      const movies = response.data.results;

      for (const tmdbMovie of movies) {
        // Check if tmdb_id already exists in SQLite
        const existing = await movieRepo.findOne({ where: { tmdb_id: tmdbMovie.id } });
        
        if (!existing) {
          // Resolve genre IDs
          const movieGenres: Genre[] = [];
          for (const genreId of tmdbMovie.genre_ids || []) {
            let genre = await genreRepo.findOne({ where: { id: genreId } });
            if (!genre && TMDB_GENRES[genreId]) {
              genre = genreRepo.create({ id: genreId, name: TMDB_GENRES[genreId] });
              await genreRepo.save(genre);
            }
            if (genre) {
              movieGenres.push(genre);
            }
          }

          const genreNames = movieGenres.map(g => g.name);

          const newMovie = movieRepo.create({
            id: crypto.randomUUID(),
            tmdb_id: tmdbMovie.id,
            title: tmdbMovie.title,
            description: tmdbMovie.overview,
            poster_url: tmdbMovie.poster_path ? `https://image.tmdb.org/t/p/w780${tmdbMovie.poster_path}` : null,
            backdrop_path: tmdbMovie.backdrop_path ? `https://image.tmdb.org/t/p/original${tmdbMovie.backdrop_path}` : null,
            rating: tmdbMovie.vote_average,
            release_year: tmdbMovie.release_date ? parseInt(tmdbMovie.release_date.substring(0, 4)) : null,
            genres: movieGenres,
            video_url: `https://vidsrc.xyz/embed/movie/${tmdbMovie.id}`,
            is_active: true,
            is_published: true,
            metadata: { 
              genre_names: genreNames,
              fallback_url: `https://vidsrc.xyz/embed/movie/${tmdbMovie.id}`
            }
          });

          await movieRepo.save(newMovie);
          importedCount++;
          console.log(`Imported: ${newMovie.title}`);
        } else {
          console.log(`Skipped (already exists): ${tmdbMovie.title}`);
        }
      }
    } catch (error: any) {
      console.error(`Error fetching page ${page}:`, error.message);
    }
  }

  console.log(`\n✅ Imported ${importedCount} movies`);
  process.exit(0);
}

runBulkImport();
