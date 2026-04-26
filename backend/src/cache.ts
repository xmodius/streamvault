// src/cache.ts – Using flat-cache (stable, simple, no ESM drama)
import flatCache from 'flat-cache';
import path from 'path';
import fs from 'fs';

// Ensure cache directory exists
const cacheDir = path.join(process.cwd(), 'data', 'cache');
if (!fs.existsSync(cacheDir)) {
    fs.mkdirSync(cacheDir, { recursive: true });
}

// Create a cache instance with a unique ID
// flat-cache handles all file I/O internally – no broken exports!
const cacheInstance = flatCache.load('streaming_cache', cacheDir);

// Optional: Try Redis if available (but don't crash if not)
let redisClient: any = null;
let useRedis = false;

// Attempt Redis in background (non-blocking)
const initRedis = async () => {
    try {
        if (!process.env.REDIS_URL) return;
        // Dynamic import to avoid breaking if redis isn't installed
        const Redis = (await import('ioredis')).default;
        const client = new Redis(process.env.REDIS_URL);
        await client.set('health', 'ok');
        const test = await client.get('health');
        if (test === 'ok') {
            redisClient = client;
            useRedis = true;
            await client.del('health');
            console.log('✅ Redis cache connected (optional enhancement)');
        }
    } catch (err) {
        console.log('📁 Using file-based cache (Redis unavailable)');
    }
};
initRedis();

// Unified cache interface – flat-cache as primary, Redis as optional accelerator
export const cache = {
    // Get value by key
    get: async (key: string): Promise<any> => {
        // Try Redis first if available
        if (useRedis && redisClient) {
            const val = await redisClient.get(key);
            if (val !== null) return val;
        }
        // Fallback to flat-cache (always works)
        return cacheInstance.getKey(key);
    },

    // Set value with optional TTL (seconds)
    set: async (key: string, value: any, ttlSeconds?: number): Promise<void> => {
        // Store in flat-cache first (reliable)
        cacheInstance.setKey(key, value);
        cacheInstance.save(); // Persist to disk immediately
        
        // Also store in Redis if available (for faster reads)
        if (useRedis && redisClient) {
            if (ttlSeconds) {
                await redisClient.setex(key, ttlSeconds, value);
            } else {
                await redisClient.set(key, value);
            }
        }
    },

    // Delete a key
    del: async (key: string): Promise<void> => {
        cacheInstance.removeKey(key);
        cacheInstance.save();
        if (useRedis && redisClient) {
            await redisClient.del(key);
        }
    },

    // Clear entire cache
    clear: async (): Promise<void> => {
        flatCache.clearAll();
        if (useRedis && redisClient) {
            await redisClient.flushdb();
        }
    }
};

console.log('📁 Cache layer ready (flat-cache + optional Redis)');
