// src/workers/transcode.worker.ts
import { Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs';
import { db } from '../db';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = process.env.REDIS_URL;

// Setup output directory
const UPLOADS_DIR = path.join(__dirname, '../../uploads');
const HLS_DIR = path.join(UPLOADS_DIR, 'hls');

if (!fs.existsSync(HLS_DIR)) {
  fs.mkdirSync(HLS_DIR, { recursive: true });
}

export const startWorker = () => {
  if (!redisUrl) {
    console.log('📁 Transcode worker disabled (REDIS_URL not set)');
    return;
  }

  try {
    const connection = new IORedis(redisUrl, { 
      maxRetriesPerRequest: null,
      lazyConnect: true
    });

    connection.on('error', (err) => {
      console.warn('⚠️ Worker Redis connection error:', err.message);
    });

    const worker = new Worker(
      'transcode_video',
      async (job: Job) => {
        const { movieId, rawFilePath } = job.data;
        console.log(`[Worker] Starting job ${job.id} for movie ${movieId}`);

        const movieOutputDir = path.join(HLS_DIR, movieId);
        if (!fs.existsSync(movieOutputDir)) {
          fs.mkdirSync(movieOutputDir);
        }

        const m3u8Path = path.join(movieOutputDir, 'master.m3u8');
        const tsPathPattern = path.join(movieOutputDir, 'segment_%03d.ts');

        return new Promise((resolve, reject) => {
          ffmpeg(rawFilePath)
            .outputOptions([
              '-profile:v main',
              '-vf scale=-2:720',
              '-c:v libx264',
              '-crf 20',
              '-g 48',
              '-keyint_min 48',
              '-sc_threshold 0',
              '-c:a aac',
              '-b:a 128k',
              '-hls_time 4',
              '-hls_playlist_type vod',
              `-hls_segment_filename ${tsPathPattern}`
            ])
            .output(m3u8Path)
            .on('progress', (progress) => {
              console.log(`[Worker Job ${job.id}] Processing: ${progress.percent?.toFixed(2)}% done`);
            })
            .on('end', async () => {
              console.log(`[Worker Job ${job.id}] Transcoding finished!`);
              
              try {
                const streamUrl = `/uploads/hls/${movieId}/master.m3u8`;
                await db.query('UPDATE movies SET video_url = $1, is_published = true WHERE id = $2', [streamUrl, movieId]);
                console.log(`[Worker] Database updated for movie ${movieId}`);
                
                if (fs.existsSync(rawFilePath)) {
                    fs.unlinkSync(rawFilePath);
                }
                
                resolve('Transcoding Complete');
              } catch (dbErr) {
                console.error('[Worker] DB Update Failed', dbErr);
                reject(dbErr);
              }
            })
            .on('error', (err) => {
              console.error(`[Worker Job ${job.id}] FFmpeg Error:`, err);
              reject(err);
            })
            .run();
        });
      },
      { connection }
    );

    worker.on('completed', (job) => {
      console.log(`[Worker] Job ${job.id} has completed!`);
    });

    worker.on('failed', (job, err) => {
      console.log(`[Worker] Job ${job?.id} has failed with ${err.message}`);
    });

    console.log('[Worker] Transcode worker started (Redis connected)');
    return worker;
  } catch (err) {
    console.log('📁 Transcode worker disabled (Redis unavailable)');
  }
};

// Start the worker
startWorker();
