// src/services/queue.service.ts
import { Queue } from 'bullmq';
import IORedis from 'ioredis';

const redisUrl = process.env.REDIS_URL;
let queue: Queue | null = null;
let useQueue = false;

function getQueue() {
  if (queue) return queue;
  if (!redisUrl) {
    console.log('📁 Queue disabled (REDIS_URL not set)');
    return null;
  }
  try {
    const connection = new IORedis(redisUrl, {
      maxRetriesPerRequest: null,
      lazyConnect: true // Don't connect immediately
    });
    
    // Add error handler to prevent crashing the whole process
    connection.on('error', (err) => {
      if (useQueue) {
        console.warn('⚠️ Redis Queue connection lost:', err.message);
        useQueue = false;
      }
    });

    queue = new Queue('transcode_video', { connection });
    useQueue = true;
    return queue;
  } catch (err) {
    console.log('📁 Queue disabled (Redis unavailable)');
    return null;
  }
}

export async function addTranscodeJob(movieId: string, rawFilePath: string) {
  const q = getQueue();
  if (!q || !useQueue) {
    console.log(`[Queue] Skipping queue for movie ${movieId} (Redis unavailable). You might need to transcode manually or fix Redis.`);
    return;
  }
  try {
    console.log(`[Queue] Adding transcode job for movie: ${movieId}`);
    await q.add('transcode', { movieId, rawFilePath });
  } catch (err) {
    console.error('[Queue] Unable to enqueue transcode job:', err);
    // Non-blocking error
  }
}
