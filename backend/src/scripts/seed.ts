// src/scripts/seed.ts
import 'reflect-metadata';
import 'dotenv/config';
import { initializeDatabase, AppDataSource } from '../database';
import { Movie } from '../entities/Movie';

async function seed() {
    try {
        console.log('🌱 Starting database seed...');
        await initializeDatabase();
        const repo = AppDataSource.getRepository(Movie);
        
        const count = await repo.count();
        if (count === 0) {
            const sampleMovies = [
                { 
                    id: 'mov-001', tmdb_id: 550, title: 'Fight Club', release_year: 1999, rating: 8.8, duration_min: 139, is_active: true, is_published: true,
                    description: 'An underground fight club that evolves into something much more.',
                    genres: ['Drama'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/pB8BM79vS0v87u3p8eB6STI1fS.jpg'
                },
                { 
                    id: 'mov-002', tmdb_id: 13, title: 'Forrest Gump', release_year: 1994, rating: 8.8, duration_min: 142, is_active: true, is_published: true,
                    description: 'The world will never be the same once you have seen it through the eyes of Forrest Gump.',
                    genres: ['Comedy', 'Drama', 'Romance'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/arw2vcBveWOVZr6pxY9L3vEWM1P.jpg'
                },
                {
                    id: 'mov-003', tmdb_id: 157336, title: 'Interstellar', release_year: 2014, rating: 8.4, duration_min: 169, is_active: true, is_published: true,
                    description: 'A group of explorers travel through a wormhole in space.',
                    genres: ['Adventure', 'Drama', 'Science Fiction'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg'
                },
                {
                    id: 'mov-004', tmdb_id: 27205, title: 'Inception', release_year: 2010, rating: 8.3, duration_min: 148, is_active: true, is_published: true,
                    description: 'A thief who steals corporate secrets through the use of dream-sharing technology.',
                    genres: ['Action', 'Science Fiction', 'Adventure'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/edv5bs1pSaliS0dfR2qofh9pcnW.jpg'
                },
                {
                    id: 'mov-005', tmdb_id: 155, title: 'The Dark Knight', release_year: 2008, rating: 8.5, duration_min: 152, is_active: true, is_published: true,
                    description: 'When the menace known as the Joker wreaks havoc and chaos on the people of Gotham.',
                    genres: ['Action', 'Crime', 'Drama'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDp9QEQvTlvqORnS9B7.jpg'
                },
                {
                    id: 'mov-006', tmdb_id: 680, title: 'Pulp Fiction', release_year: 1994, rating: 8.9, duration_min: 154, is_active: true, is_published: true,
                    description: 'The lives of two mob hitmen, a boxer, a gangster and his wife.',
                    genres: ['Crime', 'Thriller'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/d5iIl9h9btztUqyqyU7CcO3uKTM.jpg'
                },
                {
                    id: 'mov-007', tmdb_id: 122, title: 'The Lord of the Rings: The Return of the King', release_year: 2003, rating: 8.9, duration_min: 201, is_active: true, is_published: true,
                    description: 'Gandalf and Aragorn lead the World of Men against Sauron\'s army.',
                    genres: ['Adventure', 'Fantasy', 'Action'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/rCzpEXqKCMAtTMzKFSRSqqvXzKm.jpg'
                },
                {
                    id: 'mov-008', tmdb_id: 424, title: 'Schindler\'s List', release_year: 1993, rating: 8.6, duration_min: 195, is_active: true, is_published: true,
                    description: 'In German-occupied Poland during World War II, industrialist Oskar Schindler.',
                    genres: ['Drama', 'History', 'War'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/sF1U4EUpo6S3vRm9gTVO27H1pYV.jpg'
                },
                {
                    id: 'mov-009', tmdb_id: 769, title: 'Goodfellas', release_year: 1990, rating: 8.5, duration_min: 145, is_active: true, is_published: true,
                    description: 'The story of Henry Hill and his life in the mob.',
                    genres: ['Drama', 'Crime'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/aKuFiU8tMnMgS6Sqk9wt6u9PCDY.jpg'
                },
                {
                    id: 'mov-010', tmdb_id: 238, title: 'The Godfather', release_year: 1972, rating: 9.2, duration_min: 175, is_active: true, is_published: true,
                    description: 'Spanning the years 1945 to 1955, a chronicle of the fictional Italian-American Corleone crime family.',
                    genres: ['Drama', 'Crime'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/3bhkrjYpkERo3h6G9w5a9R4MTBa.jpg'
                },
                {
                    id: 'mov-011', tmdb_id: 240, title: 'The Godfather Part II', release_year: 1974, rating: 9.0, duration_min: 202, is_active: true, is_published: true,
                    description: 'The early life and career of Vito Corleone in 1920s New York City.',
                    genres: ['Drama', 'Crime'],
                    poster_url: 'https://image.tmdb.org/t/p/w500/hek3qGvRD1m6z9WrpC41rK7cyVf.jpg'
                }
            ];

            const genreRepo = AppDataSource.getRepository('genres');

            for (const movieData of sampleMovies) {
                const { genres: genreNames, ...data } = movieData;
                
                // Save movie first to get it into the DB
                const movie = await repo.save(repo.create(data));
                
                // Link genres
                if (genreNames) {
                    const genres: any[] = [];
                    for (const name of genreNames) {
                        let g = await genreRepo.findOne({ where: { name } });
                        if (!g) {
                            g = await genreRepo.save(genreRepo.create({ name })) as any;
                        }
                        if (g) genres.push(g);
                    }
                    movie.genres = genres as any;
                    await repo.save(movie);
                }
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
