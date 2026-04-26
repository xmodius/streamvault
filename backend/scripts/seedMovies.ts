// scripts/seedMovies.ts (minimal working version)
import 'dotenv/config';
import { initializeDatabase, AppDataSource } from '../src/database';
import { Movie } from '../src/entities/Movie';

async function seed() {
    try {
        await initializeDatabase();
        const repo = AppDataSource.getRepository(Movie);
        
        const count = await repo.count();
        if (count === 0) {
            const sampleMovies = [
                { 
                    tmdb_id: 550, 
                    title: 'Fight Club', 
                    overview: 'An insomniac office worker and a devil-care soapmaker form an underground fight club that evolves into something much, much more.', 
                    genres: ['Drama'], 
                    is_active: true,
                    poster_path: 'https://image.tmdb.org/t/p/w500/pB8BM79vS0v87u3p8eB6STI1fS.jpg'
                },
                { 
                    tmdb_id: 13, 
                    title: 'Forrest Gump', 
                    overview: 'The presidencies of Kennedy and Johnson, the Vietnam War, the Watergate scandal and other historical events unfold from the perspective of an Alabama man with an IQ of 75, whose only desire is to be reunited with his childhood sweetheart.', 
                    genres: ['Comedy', 'Drama', 'Romance'], 
                    is_active: true,
                    poster_path: 'https://image.tmdb.org/t/p/w500/arw2vcBveWOVZr6pxY9L3vEWM1P.jpg'
                },
            ];
            for (const movie of sampleMovies) {
                await repo.save(repo.create(movie));
            }
            console.log('✅ Seeded sample movies');
        } else {
            console.log(`📊 Already have ${count} movies`);
        }
    } catch (err) {
        console.error('❌ Seeding failed:', err);
    } finally {
        process.exit(0);
    }
}

seed();
