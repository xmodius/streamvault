import { Router } from 'express';
import { cache } from '../cache';
import { AppDataSource } from '../database';
import { Movie } from '../entities/Movie';
import { Brackets } from 'typeorm';

const router = Router();

router.get('/', async (req: any, res: any) => {
  try {
    const q = req.query.q as string;
    if (!q) return res.json([]);

    const cacheKey = `search:${q.toLowerCase()}`;
    const cached = await cache.get(cacheKey);

    if (cached) {
      return res.json(JSON.parse(cached));
    }

    const repo = AppDataSource.getRepository(Movie);

    const results = await repo
      .createQueryBuilder('movie')
      .where(
        new Brackets((qb) => {
          qb.where('movie.title LIKE :q', { q: `%${q}%` }).orWhere(
            'movie.description LIKE :q',
            { q: `%${q}%` }
          );
        })
      )
      .andWhere('movie.is_published = true')
      .limit(20)
      .getMany();

    await cache.set(cacheKey, JSON.stringify(results), 900);
    res.json(results);
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
});

export default router;
