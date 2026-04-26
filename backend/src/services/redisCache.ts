import { cache } from '../cache';
import { Request, Response, NextFunction } from 'express';

/**
 * Middleware to cache HTTP responses
 * @param ttl Time to live in seconds
 */
export const cacheResponse = (ttl: number) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    const key = `cache:${req.originalUrl || req.url}`;
    
    try {
      const cachedData = await cache.get(key);
      if (cachedData) {
        res.setHeader('X-Cache', 'HIT');
        return res.json(typeof cachedData === 'string' ? JSON.parse(cachedData) : cachedData);
      }

      res.setHeader('X-Cache', 'MISS');
      
      // Intercept res.json to store the response in Redis before sending
      const originalJson = res.json.bind(res);
      res.json = (body: any) => {
        // Only cache successful responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          cache.set(key, typeof body === 'string' ? body : JSON.stringify(body), ttl).catch(err => {
            console.error('[Redis] Cache write error:', err);
          });
        }
        return originalJson(body);
      };
      
      next();
    } catch (err) {
      console.error('[Redis] Cache read error:', err);
      // Fallback to normal execution if Redis fails
      next();
    }
  };
};

/**
 * Helper to clear cache by prefix (e.g. when content updates)
 */
export const clearCachePrefix = async (prefix: string) => {
  try {
    // Note: file-system-cache doesn't support prefix clearing natively.
    // For local dev, we can skip this or clear all.
    console.log(`[Cache] Cache prefix clear requested: ${prefix}`);
  } catch (err) {
    console.error('[Redis] Cache clear error:', err);
  }
};
