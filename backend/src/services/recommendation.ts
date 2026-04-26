import { AppDataSource } from '../database';
import { Movie } from '../entities/Movie';
import { WatchHistory } from '../entities/WatchHistory';

export async function getRecommendations(userId: number): Promise<Movie[]> {
  try {
    const historyRepo = AppDataSource.getRepository(WatchHistory);
    const movieRepo = AppDataSource.getRepository(Movie);

    // Get last 5 watched movies with their metadata
    const history = await historyRepo.find({
      where: { user: { id: userId } },
      relations: ['movie'],
      order: { watchedAt: 'DESC' },
      take: 5,
    });

    if (history.length === 0) {
      // Fallback: Get top 20 movies by rating if no history
      return movieRepo.find({ 
        where: { is_published: true },
        order: { rating: 'DESC' }, 
        take: 20 
      });
    }

    // Extract genre ids from watched movies to build a profile
    const watchedGenreIds = history.flatMap(h => h.movie.genres?.map(g => g.id) ?? []);
    const genreFrequency = watchedGenreIds.reduce((acc, id) => {
      acc[id] = (acc[id] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    // Fetch candidate movies
    const allMovies = await movieRepo.find({
        where: { is_published: true },
        take: 100 // Limit candidates for performance
    });

    // Simple scoring based on genre overlap
    const scored = allMovies
      .map(movie => {
        const score = (movie.genres ?? []).reduce((sum, g) => sum + (genreFrequency[g.id] || 0), 0);
        return { movie, score };
      })
      .filter(item => !history.some(h => h.movie.id === item.movie.id)) // Exclude already watched
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)
      .map(item => item.movie);

    return scored;
  } catch (err) {
    console.error('Recommendation engine error:', err);
    return [];
  }
}
