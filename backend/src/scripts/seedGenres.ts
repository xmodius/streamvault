/**
 * src/scripts/seedGenres.ts
 * Seeds all 19 TMDB genre IDs into the genres table using TypeORM save.
 * Run: npm run seed:genres
 */
import 'reflect-metadata';
import 'dotenv/config';
import { initializeDatabase, AppDataSource } from '../database';
import { Genre } from '../entities/Genre';

const TMDB_GENRES: { id: number; name: string }[] = [
  { id: 28,    name: 'Action' },
  { id: 12,    name: 'Adventure' },
  { id: 16,    name: 'Animation' },
  { id: 35,    name: 'Comedy' },
  { id: 80,    name: 'Crime' },
  { id: 99,    name: 'Documentary' },
  { id: 18,    name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14,    name: 'Fantasy' },
  { id: 36,    name: 'History' },
  { id: 27,    name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648,  name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878,   name: 'Science Fiction' },
  { id: 10770, name: 'TV Movie' },
  { id: 53,    name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37,    name: 'Western' },
];

async function seed() {
  try {
    console.log('🌱 Seeding genres...');
    await initializeDatabase();
    
    const genreRepo = AppDataSource.getRepository(Genre);
    let created = 0;

    for (const tg of TMDB_GENRES) {
      const existing = await genreRepo.findOne({ where: { id: tg.id } });
      if (existing) {
        if (existing.name !== tg.name) {
          existing.name = tg.name;
          await genreRepo.save(existing);
          console.log(`  🔄 Updated: ${tg.name}`);
        } else {
          console.log(`  ⏩ ${tg.name} already exists`);
        }
      } else {
        const newGenre = genreRepo.create({ id: tg.id, name: tg.name });
        await genreRepo.save(newGenre);
        created++;
        console.log(`  ✅ Inserted: ${tg.name}`);
      }
    }

    console.log(`\n✨ Genre seed complete — ${created} newly inserted.`);
  } catch (err) {
    console.error('❌ Genre seed failed:', err);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

seed();
