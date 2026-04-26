import request from 'supertest';
import express from 'express';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { db } from '../../src/db';
import { cache } from '../../src/cache';

jest.mock('../../src/db', () => ({
  db: {
    query: jest.fn<any>(),
  },
}));

jest.mock('../../src/cache', () => ({
  cache: {
    get: jest.fn<any>(),
    set: jest.fn<any>().mockResolvedValue(undefined),
    del: jest.fn<any>().mockResolvedValue(undefined),
    clear: jest.fn<any>().mockResolvedValue(undefined),
  },
}));

import contentRouter from '../../src/routes/content';

const app = express();
app.use(express.json());
app.use('/content', contentRouter);

describe('Content API Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Re-apply default implementation after clearAllMocks clears call history
    (cache.set as jest.Mock<any>).mockResolvedValue(undefined);
  });

  describe('GET /content/movies', () => {
    it('should return a list of movies and cache the result', async () => {
      const mockMovies = [{ id: 1, title: 'Test Movie', type: 'movie' }];

      (cache.get as jest.Mock<any>).mockResolvedValue(null); // cache miss
      (db.query as jest.Mock<any>).mockResolvedValueOnce({ rows: mockMovies });

      const response = await request(app).get('/content/movies');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockMovies);
      expect(db.query).toHaveBeenCalledTimes(1);
      expect(cache.get).toHaveBeenCalled();
    });

    it('should return cached movies on cache hit', async () => {
      const mockMovies = [{ id: 1, title: 'Cached Movie', type: 'movie' }];

      (cache.get as jest.Mock<any>).mockResolvedValue(JSON.stringify(mockMovies)); // cache hit

      const response = await request(app).get('/content/movies');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockMovies);
      expect(db.query).not.toHaveBeenCalled();
    });
  });

  describe('GET /content/search', () => {
    it('should require a query parameter', async () => {
      (cache.get as jest.Mock<any>).mockResolvedValue(null);
      const response = await request(app).get('/content/search');
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Search query is required');
    });
  });
});
