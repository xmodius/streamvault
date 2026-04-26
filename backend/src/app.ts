import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

// Import Routes
import authRoutes from './routes/auth';
import githubRoutes from './routes/github';
import contentRoutes from './routes/content';
import searchRoutes from './routes/search';
import userRoutes from './routes/user';
import uploadRoutes from './routes/upload';
import recommendationsRoutes from './routes/recommendations';
import adminRoutes from './routes/admin';
import analyticsRoutes from './routes/analytics';
import socialRoutes from './routes/social';
import muxRoutes from './routes/mux';
import tvRoutes from './routes/tv';
import { AppDataSource } from './database';
import { cache } from './cache';

dotenv.config();

const app = express();

// Debug route to check DB path and content
const DB_PATH = path.join(__dirname, '../data/streaming.db');
app.get('/debug/db', async (req: Request, res: Response) => {
  const fs = await import('fs');
  const movies = await AppDataSource.getRepository('Movie').find();
  res.json({ dbPath: DB_PATH, dbExists: fs.existsSync(DB_PATH), movies: movies.map((m: any) => ({ id: m.id, title: m.title })) });
});

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
  exposedHeaders: ['Content-Range', 'X-Total-Count'],
}));
// Raw body for Mux webhook signature verification; JSON for everything else
app.use('/api/mux/webhook', express.raw({ type: 'application/json' }));
app.use(express.json());

app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Health check — reports DB readiness and content count
app.get('/health', async (req: Request, res: Response) => {
  const dbOk = AppDataSource.isInitialized;
  let movieCount = 0;
  let seriesCount = 0;
  let genreCount = 0;

  try {
    if (dbOk) {
      const movieRepo = AppDataSource.getRepository('Movie');
      const seriesRepo = AppDataSource.getRepository('Series');
      const genreRepo = AppDataSource.getRepository('Genre');
      if (movieRepo) movieCount = await movieRepo.count();
      if (seriesRepo) seriesCount = await seriesRepo.count();
      if (genreRepo) genreCount = await genreRepo.count();
    }
  } catch {
    // counts unavailable
  }

  let cacheOk = false;
  try {
    await cache.set('health_test', '1', 5);
    await cache.get('health_test');
    cacheOk = true;
  } catch {
    cacheOk = false;
  }

  const threshold = 10;
  const status = movieCount >= threshold ? 'ready' : 'seeding_needed';

  res.json({
    status,
    db: dbOk,
    cache: cacheOk,
    content: { movies: movieCount, series: seriesCount, genres: genreCount },
    threshold,
    timestamp: new Date().toISOString(),
  });
});

// Route Mounts
app.use('/api/auth', authRoutes);
app.use('/api/github', githubRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/user', userRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/recommendations', recommendationsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/mux', muxRoutes);
app.use('/api/tv', tvRoutes);

// Serve HLS streams and uploaded files statically with explicit MIME types and CORS
app.use('/uploads', express.static(path.join(__dirname, '../../uploads'), {
  setHeaders: (res, filePath) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (filePath.endsWith('.m3u8')) {
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    } else if (filePath.endsWith('.ts')) {
      res.setHeader('Content-Type', 'video/MP2T');
    }
  }
}));

// Global Error Handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('[Error]', err.stack);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

export default app;
